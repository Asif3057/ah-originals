-- =====================================================================
-- AH Originals: database schema for Supabase
--
-- How to use: Supabase dashboard → SQL Editor → New query → paste this
-- whole file → Run. It is safe to run again later: it only creates what
-- is missing and replaces the functions with their latest version.
--
-- Security model: the website talks to the database ONLY from the server,
-- using the secret key kept in .env.local. Row Level Security is switched
-- on for every table with no policies, so the public (anon) key can read
-- or change nothing, and the functions below can't be called with it.
-- =====================================================================

-- ---------- catalogue ----------

create table if not exists public.categories (
  slug        text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null check (length(btrim(name)) > 0),
  description text not null default '',
  active      boolean not null default false,  -- false = hidden / "Coming soon"
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.subcategories (
  category_slug text not null references public.categories(slug) on delete cascade,
  slug          text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null check (length(btrim(name)) > 0),
  sort_order    int not null default 0,
  primary key (category_slug, slug)
);

create table if not exists public.products (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name              text not null check (length(btrim(name)) > 0),
  description       text not null default '',
  category_slug     text not null,
  type              text not null,                -- a subcategory slug of the category
  gender            text not null check (gender in ('men', 'women', 'boys', 'girls', 'unisex')),
  fit               text not null,                -- checked by the app (lib/types.ts)
  price             int  not null check (price > 0),           -- whole PKR
  sale_price        int  check (sale_price > 0 and sale_price < price),
  size_system       text not null,                -- a key from lib/sizes.ts
  colours           jsonb not null default '[]' check (jsonb_typeof(colours) = 'array'),  -- [{name, hex}]
  details           text[] not null default '{}',
  fabric            text not null default '',
  care              text[] not null default '{}',
  collections       text[] not null default '{}',
  complete_the_look text[] not null default '{}',
  is_new            boolean not null default false,
  best_seller_rank  int check (best_seller_rank > 0),
  published         boolean not null default true,  -- false = draft, hidden from the shop
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- a product's type must be one of its category's subcategories
  foreign key (category_slug, type) references public.subcategories(category_slug, slug)
);
create index if not exists products_category_idx on public.products (category_slug, type);

-- Stock per colour and size
create table if not exists public.product_variants (
  product_id uuid not null references public.products(id) on delete cascade,
  colour     text not null,
  size       text not null,
  stock      int  not null default 0 check (stock >= 0),
  primary key (product_id, colour, size)
);

create table if not exists public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products(id) on delete cascade,
  colour       text not null,
  url          text not null,
  storage_path text,          -- path in the product-images bucket (null for built-in placeholders)
  alt          text not null default '',
  sort_order   int  not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images (product_id, colour, sort_order);

-- ---------- orders ----------

do $$ begin
  create type public.order_status as enum ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled');
exception when duplicate_object then null;
end $$;

create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    text not null unique,
  status          public.order_status not null default 'pending',
  customer_name   text not null,
  mobile          text not null,
  email           text not null default '',
  city            text not null,
  address         text not null,
  landmark        text not null default '',
  payment_method  text not null check (payment_method in ('cod', 'transfer')),
  transfer_via    text check (transfer_via in ('bank', 'jazzcash', 'easypaisa')),
  screenshot_path text,       -- path in the private payment-screenshots bucket
  subtotal        int not null check (subtotal >= 0),
  shipping        int not null check (shipping >= 0),
  total           int not null check (total >= 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- Added later (safe to re-run): when each status was reached, and courier details
alter table public.orders add column if not exists confirmed_at    timestamptz;
alter table public.orders add column if not exists shipped_at      timestamptz;
alter table public.orders add column if not exists delivered_at    timestamptz;
alter table public.orders add column if not exists cancelled_at    timestamptz;
alter table public.orders add column if not exists courier         text not null default '';
alter table public.orders add column if not exists tracking_number text not null default '';

create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

-- Each line keeps a copy of the name and price at the time of the order.
create table if not exists public.order_items (
  id           bigint generated always as identity primary key,
  order_id     uuid not null references public.orders(id) on delete cascade,
  product_id   uuid references public.products(id) on delete set null,
  product_slug text not null,
  product_name text not null,
  colour       text not null,
  size         text not null,
  quantity     int  not null check (quantity > 0),
  unit_price   int  not null check (unit_price >= 0),
  line_total   int  not null check (line_total >= 0)
);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- ---------- place an order (all or nothing) ----------
-- Prices come from the products table, never from the browser. Stock rows are
-- locked, checked and reduced in one transaction, so two customers can't buy
-- the last item at the same time. On any problem nothing is saved and the
-- error is raised as CART_ERRORS with one message per line in DETAIL.

create or replace function public.place_order(
  p_order jsonb,
  p_items jsonb,
  p_shipping_rate int,
  p_free_threshold int
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_errors   text[] := '{}';
  v_lines    jsonb := '[]';
  v_subtotal int := 0;
  v_shipping int;
  v_number   text;
  v_order_id uuid;
  r          record;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'CART_ERRORS' using detail = 'Your cart is empty';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'CART_ERRORS' using detail = 'Too many items in one order';
  end if;

  -- Lock the stock rows involved (in a fixed order, so orders never deadlock)
  perform 1
  from public.product_variants v
  join public.products p on p.id = v.product_id
  join jsonb_to_recordset(p_items) as i(slug text, colour text, size text, quantity int)
    on i.slug = p.slug and i.colour = v.colour and i.size = v.size
  order by v.product_id, v.colour, v.size
  for update of v;

  for r in
    select g.slug, g.colour, g.size, g.quantity,
           p.id as product_id, p.name,
           coalesce(p.sale_price, p.price) as unit_price,
           v.stock
    from (
      select i.slug, i.colour, i.size, sum(i.quantity)::int as quantity
      from jsonb_to_recordset(p_items) as i(slug text, colour text, size text, quantity int)
      group by i.slug, i.colour, i.size
    ) g
    left join public.products p
      on p.slug = g.slug and p.published
     and exists (select 1 from public.categories c where c.slug = p.category_slug and c.active)
    left join public.product_variants v
      on v.product_id = p.id and v.colour = g.colour and v.size = g.size
    order by g.slug, g.colour, g.size
  loop
    if r.product_id is null then
      v_errors := array_append(v_errors, 'An item in your cart is no longer available'::text);
    elsif r.quantity is null or r.quantity < 1 or r.quantity > 20 then
      v_errors := array_append(v_errors, format('%s: invalid quantity', r.name)::text);
    elsif r.stock is null then
      v_errors := array_append(v_errors, format('%s (%s, %s) is no longer available', r.name, r.colour, r.size)::text);
    elsif r.stock = 0 then
      v_errors := array_append(v_errors, format('%s (%s, %s) is sold out', r.name, r.colour, r.size)::text);
    elsif r.quantity > r.stock then
      v_errors := array_append(v_errors, format('%s (%s, %s): only %s left', r.name, r.colour, r.size, r.stock)::text);
    else
      v_subtotal := v_subtotal + r.unit_price * r.quantity;
      v_lines := v_lines || jsonb_build_object(
        'productId', r.product_id, 'slug', r.slug, 'name', r.name,
        'colour', r.colour, 'size', r.size, 'quantity', r.quantity,
        'unitPrice', r.unit_price, 'lineTotal', r.unit_price * r.quantity);
    end if;
  end loop;

  if cardinality(v_errors) > 0 then
    raise exception 'CART_ERRORS' using detail = array_to_string(v_errors, E'\n');
  end if;

  v_shipping := case when v_subtotal >= p_free_threshold then 0 else p_shipping_rate end;

  -- Order number like AH-261215-4827 (Pakistan date + 4 random digits)
  loop
    v_number := 'AH-' || to_char(now() at time zone 'Asia/Karachi', 'YYMMDD') || '-'
                || (1000 + floor(random() * 9000))::int::text;
    exit when not exists (select 1 from public.orders o where o.order_number = v_number);
  end loop;

  insert into public.orders (
    order_number, customer_name, mobile, email, city, address, landmark,
    payment_method, transfer_via, screenshot_path, subtotal, shipping, total)
  values (
    v_number, p_order->>'name', p_order->>'mobile', coalesce(p_order->>'email', ''),
    p_order->>'city', p_order->>'address', coalesce(p_order->>'landmark', ''),
    p_order->>'payment', nullif(p_order->>'transferVia', ''), nullif(p_order->>'screenshotPath', ''),
    v_subtotal, v_shipping, v_subtotal + v_shipping)
  returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, product_slug, product_name, colour, size, quantity, unit_price, line_total)
  select v_order_id, l."productId", l.slug, l.name, l.colour, l.size, l.quantity, l."unitPrice", l."lineTotal"
  from jsonb_to_recordset(v_lines) as l(
    "productId" uuid, slug text, name text, colour text, size text,
    quantity int, "unitPrice" int, "lineTotal" int);

  update public.product_variants v
  set stock = v.stock - l.quantity
  from jsonb_to_recordset(v_lines) as l("productId" uuid, colour text, size text, quantity int)
  where v.product_id = l."productId" and v.colour = l.colour and v.size = l.size;

  return jsonb_build_object(
    'id', v_order_id, 'orderNumber', v_number,
    'subtotal', v_subtotal, 'shipping', v_shipping, 'total', v_subtotal + v_shipping,
    'lines', v_lines);
end;
$$;

-- ---------- change an order's status ----------
-- Cancelling puts the items back in stock. Moving an order out of
-- "cancelled" takes them out again, and fails if they're no longer in stock.

create or replace function public.set_order_status(p_order_id uuid, p_status public.order_status)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_old    public.order_status;
  v_errors text[] := '{}';
  r        record;
begin
  select status into v_old from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;
  if v_old = p_status then
    return;
  end if;

  perform 1
  from public.product_variants v
  join public.order_items oi
    on oi.product_id = v.product_id and oi.colour = v.colour and oi.size = v.size
  where oi.order_id = p_order_id
  order by v.product_id, v.colour, v.size
  for update of v;

  if p_status = 'cancelled' then
    update public.product_variants v
    set stock = v.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id
      and oi.product_id = v.product_id and oi.colour = v.colour and oi.size = v.size;
  elsif v_old = 'cancelled' then
    for r in
      select oi.product_name, oi.colour, oi.size, oi.quantity, v.stock
      from public.order_items oi
      left join public.product_variants v
        on v.product_id = oi.product_id and v.colour = oi.colour and v.size = oi.size
      where oi.order_id = p_order_id
    loop
      if r.stock is null then
        v_errors := array_append(v_errors, format('%s (%s, %s) no longer exists', r.product_name, r.colour, r.size)::text);
      elsif r.stock < r.quantity then
        v_errors := array_append(v_errors, format('%s (%s, %s): only %s in stock', r.product_name, r.colour, r.size, r.stock)::text);
      end if;
    end loop;
    if cardinality(v_errors) > 0 then
      raise exception 'STOCK_ERRORS' using detail = array_to_string(v_errors, E'\n');
    end if;
    update public.product_variants v
    set stock = v.stock - oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id
      and oi.product_id = v.product_id and oi.colour = v.colour and oi.size = v.size;
  end if;

  update public.orders set
    status       = p_status,
    updated_at   = now(),
    confirmed_at = case when p_status = 'confirmed' then now() else confirmed_at end,
    shipped_at   = case when p_status = 'shipped'   then now() else shipped_at end,
    delivered_at = case when p_status = 'delivered' then now() else delivered_at end,
    cancelled_at = case when p_status = 'cancelled' then now() else null end
  where id = p_order_id;
end;
$$;

-- ---------- save a product from the admin panel ----------
-- Creates (no id) or updates a product with its colours and stock grid.
-- Colours may carry "previousName" when renamed, so their photos follow.
-- Stock cells carry "original" (the value when the form was opened): the
-- change is applied on top of the current stock, so orders placed while the
-- form was open aren't lost. Returns the id and the storage paths of photos
-- whose colour was removed, so the app can delete those files.

create or replace function public.admin_save_product(p jsonb)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_id       uuid := nullif(p->>'id', '')::uuid;
  v_colours  jsonb;
  v_variants jsonb;
  v_removed  text[];
begin
  select coalesce(jsonb_agg(jsonb_build_object('name', c->>'name', 'hex', c->>'hex') order by ord), '[]')
  into v_colours
  from jsonb_array_elements(p->'colours') with ordinality as t(c, ord);

  if v_id is null then
    insert into public.products (
      slug, name, description, category_slug, type, gender, fit, price, sale_price,
      size_system, colours, details, fabric, care, collections, complete_the_look,
      is_new, best_seller_rank, published)
    values (
      p->>'slug', p->>'name', coalesce(p->>'description', ''), p->>'category', p->>'type',
      p->>'gender', p->>'fit', (p->>'price')::int, nullif(p->>'salePrice', '')::int,
      p->>'sizeSystem', v_colours,
      array(select jsonb_array_elements_text(coalesce(p->'details', '[]'))),
      coalesce(p->>'fabric', ''),
      array(select jsonb_array_elements_text(coalesce(p->'care', '[]'))),
      array(select jsonb_array_elements_text(coalesce(p->'collections', '[]'))),
      array(select jsonb_array_elements_text(coalesce(p->'completeTheLook', '[]'))),
      coalesce((p->>'isNew')::boolean, false), nullif(p->>'bestSellerRank', '')::int,
      coalesce((p->>'published')::boolean, true))
    returning id into v_id;
  else
    update public.products set
      slug = p->>'slug', name = p->>'name', description = coalesce(p->>'description', ''),
      category_slug = p->>'category', type = p->>'type', gender = p->>'gender', fit = p->>'fit',
      price = (p->>'price')::int, sale_price = nullif(p->>'salePrice', '')::int,
      size_system = p->>'sizeSystem', colours = v_colours,
      details = array(select jsonb_array_elements_text(coalesce(p->'details', '[]'))),
      fabric = coalesce(p->>'fabric', ''),
      care = array(select jsonb_array_elements_text(coalesce(p->'care', '[]'))),
      collections = array(select jsonb_array_elements_text(coalesce(p->'collections', '[]'))),
      complete_the_look = array(select jsonb_array_elements_text(coalesce(p->'completeTheLook', '[]'))),
      is_new = coalesce((p->>'isNew')::boolean, false),
      best_seller_rank = nullif(p->>'bestSellerRank', '')::int,
      published = coalesce((p->>'published')::boolean, true),
      updated_at = now()
    where id = v_id;
    if not found then
      raise exception 'PRODUCT_NOT_FOUND';
    end if;
  end if;

  -- Renamed colours: their photos move to the new name
  update public.product_images i
  set colour = c->>'name'
  from jsonb_array_elements(p->'colours') c
  where i.product_id = v_id
    and c->>'previousName' is not null
    and i.colour = c->>'previousName'
    and c->>'previousName' <> c->>'name';

  -- Removed colours: delete their photos (the app removes the files)
  with gone as (
    delete from public.product_images i
    where i.product_id = v_id
      and not exists (select 1 from jsonb_array_elements(v_colours) c where c->>'name' = i.colour)
    returning i.storage_path
  )
  select coalesce(array_agg(storage_path) filter (where storage_path is not null), '{}')
  into v_removed from gone;

  -- Stock grid
  perform 1 from public.product_variants where product_id = v_id for update;

  select coalesce(jsonb_agg(jsonb_build_object(
           'colour', x.colour, 'size', x.size,
           'stock', case when x.original is null or v.stock is null then x.stock
                         else greatest(0, v.stock + x.stock - x.original) end)), '[]')
  into v_variants
  from jsonb_to_recordset(coalesce(p->'variants', '[]'))
       as x(colour text, "previousColour" text, size text, stock int, original int)
  left join public.product_variants v
    on v.product_id = v_id and v.colour = coalesce(x."previousColour", x.colour) and v.size = x.size;

  delete from public.product_variants where product_id = v_id;
  insert into public.product_variants (product_id, colour, size, stock)
  select v_id, y.colour, y.size, y.stock
  from jsonb_to_recordset(v_variants) as y(colour text, size text, stock int);

  return jsonb_build_object('id', v_id, 'removedPaths', to_jsonb(v_removed));
end;
$$;

-- ---------- security ----------

alter table public.categories       enable row level security;
alter table public.subcategories    enable row level security;
alter table public.products         enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images   enable row level security;
alter table public.orders           enable row level security;
alter table public.order_items      enable row level security;

revoke all on public.categories, public.subcategories, public.products,
  public.product_variants, public.product_images, public.orders, public.order_items
  from anon, authenticated;

-- The server (secret key = service_role) needs full access. Supabase usually
-- grants this already; it's repeated here for projects that don't expose new
-- tables automatically.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.categories, public.subcategories, public.products,
  public.product_variants, public.product_images, public.orders, public.order_items
  to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke execute on function public.place_order(jsonb, jsonb, int, int) from public, anon, authenticated;
revoke execute on function public.set_order_status(uuid, public.order_status) from public, anon, authenticated;
revoke execute on function public.admin_save_product(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb, int, int) to service_role;
grant execute on function public.set_order_status(uuid, public.order_status) to service_role;
grant execute on function public.admin_save_product(jsonb) to service_role;

-- ---------- file storage ----------
-- product-images: public (anyone can view a photo by its link; only the
--   server can upload or delete).
-- payment-screenshots: private (only viewable through the admin panel).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('payment-screenshots', 'payment-screenshots', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
