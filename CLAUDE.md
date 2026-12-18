# AH Originals — project rules

E-commerce site for the fashion brand **AH Originals** (Pakistan).
Stack: Next.js (App Router) + TypeScript + Tailwind CSS v4.
Run: `npm run dev` → http://localhost:3000

## Market
- Prices are in Pakistani Rupees, shown as `Rs. 4,990`. Always format with `formatPKR()` from `lib/format.ts`. Never hard-code a currency string.

## Store settings and policies
- `data/site.ts` holds announcements, the free-delivery threshold (Rs. 3,000), the exchange window (7 days), delivery time, WhatsApp number, email, social links and `business` details (legal name, address, hours). Read policy values from there, never hard-code them in components or page text.
- Current promises: free delivery above Rs. 3,000, Cash on Delivery all over Pakistan, easy 7-day exchange.

## Database (Supabase) and admin panel
- Products, categories and orders live in **Supabase** (Postgres). Schema, functions and security: `supabase/schema.sql` (re-runnable; paste into the SQL Editor). Owner setup steps: `docs/SUPABASE_SETUP.md`.
- Secrets live only in `.env.local` (git-ignored; template `.env.local.example`): `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `RESEND_API_KEY` (plus non-secret `SITE_URL`, `EMAIL_FROM`, `ORDER_NOTIFY_EMAIL`). Never hard-code or log them, never expose them to the browser.
- All database access is server-side through `lib/supabase/server.ts` (imports `server-only`). RLS is on with no policies and the functions are revoked from anon/authenticated, so the public key can do nothing. Never add a browser Supabase client.
- Without Supabase env vars the shop falls back to the seed files `data/categories.ts` and `data/products.ts` (orders return 503, admin shows "Connect Supabase"). `npm run seed` loads the seed files into Supabase without overwriting existing rows.
- Stock changes only through the database functions: `place_order` (locks, checks and reduces stock atomically, prices from the DB), `set_order_status` (cancel restocks, un-cancel re-takes stock), `admin_save_product` (applies stock edits as a delta on current stock, moves photos on colour rename). Test SQL changes before shipping (e.g. with PGlite).
- Admin panel: `/admin` (route group `app/admin/(panel)`), password sign-in with a signed HttpOnly cookie (`lib/admin/auth.ts`). **Every admin page starts with `adminPage()` and every admin server action with `requireAdmin()`**: the layout check alone doesn't protect pages or actions. Actions live in `lib/admin/actions/`, reads in `lib/admin/data.ts`, UI in `components/admin/`.
- After any catalogue change, admin actions call `updateTag(CATALOG_TAG)` (and `revalidatePath("/admin", "layout")`); new orders call `revalidateTag(CATALOG_TAG, "max")`.
- Product photos: public `product-images` bucket (uploaded one per server action, checked by file signature, max 8 MB). Payment screenshots: private `payment-screenshots` bucket, shown in admin via 10-minute signed URLs.
- Order statuses: Pending, Confirmed, Shipped, Delivered, Cancelled (`lib/order-types.ts`, enum `order_status`). `set_order_status` records `confirmed_at` / `shipped_at` / `delivered_at` / `cancelled_at`; admins add `courier` and `tracking_number` on the order page.

## Cloudflare Workers standby (branch `cloudflare` only)
- Live site: Netlify from `main` (`next build`, unchanged). The `cloudflare` branch adds a standby copy on Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`): `wrangler.jsonc`, `open-next.config.ts`, `public/_headers`, scripts `cf:build` / `cf:preview` / `cf:deploy` / `cf:upload`. Owner guide: `docs/CLOUDFLARE_SETUP.md`.
- Deployed by Workers Builds (Cloudflare builds the `cloudflare` branch on Linux): build `npm run cf:build`, deploy `node scripts/cf-deploy.mjs`. That script runs `wrangler deploy` first (creates the Worker, KV and D1 on the first deploy) and then `opennextjs-cloudflare populateCache remote`; don't switch back to `opennextjs-cloudflare deploy`, which populates first and fails on a new Worker (code 10007).
- Cache: KV (incremental), D1 (tags, for `updateTag`/`revalidateTag`), memory queue (background refresh via `WORKER_SELF_REFERENCE`). No Durable Objects. All free-plan.
- Workers have no file system at runtime: never `readFile` at request time without a fallback. OG fonts are embedded (`lib/og-fonts.generated.ts`, `node scripts/embed-og-fonts.mts`); OG photos from `/public` fall back to the `ASSETS` binding.
- `cf:build` (used by `cf:deploy`, `cf:upload` and Workers Builds) runs `scripts/cf-strip-env.mjs` so `.env.local` secrets aren't uploaded in the bundle; runtime vars come from the Cloudflare dashboard (deploy uses `--keep-vars`).
- Client IP for attempt limits: `clientAddress()` in `lib/rate-limit.ts` (uses `CF-Connecting-IP` only when running on Workers).

## Order emails and tracking
- Confirmation emails go through Resend (`lib/email.ts`, templates in `lib/order-emails.ts`): one to the customer, one to `ORDER_NOTIFY_EMAIL`. Sent with `after()` from `/api/orders`, with idempotency keys; a failed email never fails an order. Without `RESEND_API_KEY` + `EMAIL_FROM`, nothing is sent. Setup: `docs/EMAIL_SETUP.md`.
- Email HTML must escape every customer-supplied value (`esc()`); keep inline styles and table layout, brand colours only.
- `/track-order`: lookup by order number AND mobile (`lib/actions/track-order.ts`), same message for "not found" and "wrong number", failed attempts limited per IP (`lib/rate-limit.ts`). Shows status timeline, items, totals, city, courier/tracking; never name, address or phone. `normalizeOrderNumber()` accepts loose input.

## Categories (data-driven)
- Current categories: **Men, Women, Kids**. Coming later: **Footwear, Accessories** (in the database, switched off).
- Categories are managed in **Admin → Categories** (create, switch on/off, rename, reorder, add types). Read them only through `lib/catalog.ts` (`activeCategories()`, `getActiveCategory()`, `allCategories()`). Navigation, footer links and `/[category]` routes are generated from them.
- Adding a category must need **no code changes**. New categories start switched off; category URL names can't clash with existing routes (see `RESERVED` in `lib/admin/actions/categories.ts`).
- Category, subcategory and product pages use `generateStaticParams` with dynamic params allowed, so items added in the admin panel render on first visit.
- Never hard-code category names or slugs in components or pages.
- Each category has `subcategories` (routes `/[category]/[type]`); each product's `type` must match one of its category's subcategory slugs.
- Collections live in `data/collections.ts` (routes `/collections/[slug]`); products join them via their `collections` list.
- Only products in active categories are customer-visible: use `shoppableProducts()` and the other helpers in `lib/catalog.ts`.

## Products
- Model: `lib/types.ts`. Seed/fallback data: `data/products.ts` (`ProductSeed[]`, plain data; generated sample content).
- **All product access goes through `lib/catalog.ts`** (server only, async, cached with tag `catalog`). Never import `data/products.ts` or `data/categories.ts` from pages or components. Browser components use the pure helpers in `lib/product-utils.ts`, and fetch live product data via `/api/products?slugs=` with `useProducts()` (`components/useProducts.ts`).
- Each product has: id, slug, name, description, category, type (subcategory), gender (men/women/boys/girls/unisex), fit tag (`FITS`), price, optional salePrice, colours (name + hex), sizeSystem, `variants` (stock per colour and size), badges, images (per colour, in order), collections, createdAt (for Newest), optional bestSellerRank. Derived by `completeProduct()`: `sizes` (stock per size, summed over colours), `categoryName`, `typeName`.
- Prices are whole PKR integers. A product is on sale only when `salePrice < price`.
- Stock is per **colour and size** (`stockFor(p, colour, size)`). Size buttons and quick add show the selected colour's stock; the cart can't exceed it. The size filter matches sizes in stock in any colour.
- Badges: "New" is set by hand (admin "Show New badge"). "Low Stock" is kept in step with stock automatically (`displayBadges()`, total ≤ `LOW_STOCK_THRESHOLD`).
- Images: real photos are uploaded in the admin panel. Sample products use `public/products/placeholders/*.svg`; home banners are in `public/home/placeholders/` (`npm run placeholders`).
- After editing the seed files run `npm run check:data`, which validates slugs, subcategories, sizes, colours, stock, images and collections.

## Layout
- Rotating announcement bar → sticky header → page → footer → floating WhatsApp button (all in `app/layout.tsx`).
- Shop pages live in the route group `app/(shop)` whose layout renders `components/ShopShell.tsx`; the admin panel has its own frame. The root `app/layout.tsx` only sets fonts and `<html>`.
- Main menu (`lib/navigation.ts`, async): New In, every active category, Sale. Inactive categories (Footwear for now) are hidden automatically.
- Desktop (`lg` and up): hover mega menu per category with its subcategories and "Shop by collection". Below `lg`: slide-out drawer with accordions.
- Header icons: search, account, wishlist (count), bag (count). Wishlist and bag persist in localStorage.
- Footer: Shop / Help / AH Originals / Stay in touch, plus a copyright bar. Help links start with Track Order (`/track-order`); the rest of Help and the company pages come from `data/pages.ts` (routes `/pages/[slug]`; `/pages/track-order` redirects).

## Product card and listings
- `components/ProductCard.tsx` is the only product card. Use it (or `ProductGrid` / `ProductRow`) everywhere; don't build one-off cards.
- Card: second photo on hover, badges (Sold Out, -X% in sale red, New, Low Stock), "Oversized Fit | Men" line, price with struck-through original, colour dots that switch the photo, wishlist heart, Quick Add with a stock-aware size picker (bar on hover for mouse, round + button on touch).
- Grids: 2 per row on mobile, 3 on tablet, 4 on desktop (`ProductGrid`).
- Every product list page uses `ProductListing` → `ProductBrowser`: filters (Department when several categories, Category, Size, Colour, Price, Fit) and sorting (Newest, Price low/high, Best selling). Filter logic is pure, in `lib/filters.ts`.
- Filter state lives in the URL (`?size=M,L&colour=Black&sort=price-asc`). Size filter only matches sizes in stock. Price uses the price actually paid (sale price if on sale).
- Desktop: dropdown filter bar. Mobile: "Filter & sort" button opens a full-screen panel.

## Product page
- `app/product/[slug]/page.tsx` + `components/product/` (Gallery, ProductDetails, SizeGuideModal, SizeChartTable).
- Gallery: swipe on mobile, thumbnails + hover magnify on desktop, full-screen viewer with tap/click zoom and drag to pan.
- Size Guide popup picks the chart with `chartFor(sizeSystem, gender)` from `data/sizeCharts.ts` (men, women, kids, shoes). Chart values are SAMPLE measurements until replaced.
- Add to Cart (opens the cart drawer) and Buy Now (adds, then goes to checkout).
- Delivery note and Delivery & Exchange text come from `data/site.ts` (`deliveryTime`, threshold, exchange days).
- Details & Fabric and Care come from each product's `details`, `fabric`, `care` (SAMPLE text until replaced with real labels).
- Complete the Look: hand-picked `completeTheLook` slugs, otherwise complementary types from the same department (`getCompleteTheLook`). You May Also Like: same type and department first (`getYouMayAlsoLike`).
- "Ask about this product" opens WhatsApp with the product, colour, size and link (falls back to the Contact page until a number is set).
- Customer-facing wording is "Cart" (not "Bag"). Buy Now adds the item and goes straight to checkout.

## Cart, wishlist and checkout
- Cart and wishlist are saved in the browser (localStorage) via `CartContext` / `WishlistContext`.
- Adding to cart opens the slide-in `CartDrawer` (pass `{ openDrawer: false }` to `add()` to skip, as Buy Now does). The header cart icon opens the drawer.
- `useCartLines()` joins the cart with live prices and stock; lines with stock problems block checkout. `FreeDeliveryBar` shows "Rs. X away from free delivery".
- `/checkout`: one-page guest checkout (contact, delivery address with city dropdown, payment). Rules in `lib/checkout.ts` are shared by browser and server.
- Delivery charge by city zone in `data/shipping.ts` (SAMPLE rates); free at or above `site.freeDeliveryThreshold`.
- Payment: Cash on Delivery, or Bank / JazzCash / Easypaisa transfer with a screenshot (JPG/PNG/WebP, max 5 MB, checked by file signature). Account details in `paymentAccounts` in `data/site.ts`.
- `POST /api/orders` re-validates the form, then `placeOrder()` (`lib/orders.ts`) uploads any screenshot to the private bucket and calls `place_order`, which prices from the database (never trust browser prices), checks and reduces stock, and creates the order number (`AH-YYMMDD-NNNN`). Cart problems come back as `cartErrors`.
- Thank-you page (`/checkout/thank-you?order=`) shows details only from the same browser tab (sessionStorage), so order numbers can't be used to look up other people's orders.
- Checkout pages are `noindex`.

## Home page
- Section order: hero slider → Shop by Category tiles → New Arrivals (Women/Men/Kids tabs) → split banner (Tracksuits | Hoodies) → Best Sellers → sale banner → Shop the Look → trust strip.
- All content (slides, tiles, tab order, banners, look products) lives in `data/home.ts`. Components are in `components/home/`.
- The sale banner percentage is calculated from real prices (`maxDiscountPercent()`), never typed in, so it can't overstate the discount. It hides when nothing is on sale.
- Best Sellers use `bestSellerRank` on products (set in the admin form; could later be computed from `order_items`).
- `/shop/[type]` lists one product type across all categories (e.g. all tracksuits).
- Trust strip promises must be true. "Secure payment" needs a real secure checkout before launch.

## Sizes
Each product has its own size system (`sizeSystem` in `data/products.ts`, defined in `lib/sizes.ts`):
- `adult`: XS, S, M, L, XL, XXL
- `kids`, by age: 2-3Y, 3-4Y, 5-6Y, 7-8Y, 9-10Y, 11-12Y, 13-14Y
- `shoes`: EU 24 to EU 46
- `one-size`: One Size

New size systems go in `lib/sizes.ts`. UI must render whatever sizes the product's system defines.

## Colours (Tailwind tokens in `app/globals.css`)
| Token | Hex | Use |
|---|---|---|
| `ink` | `#111111` | Black: text, primary buttons |
| `white` | `#FFFFFF` | Backgrounds |
| `sand` | `#E9E1D6` | Warm sand: sections, image placeholders, footer |
| `brown` | `#8B5E3C` | Accent: hovers, small highlights |
| `sale` | `#C62828` | Sale red: **only** for sale prices and sale labels |

Don't introduce other brand colours. Greys come from black at reduced opacity (e.g. `text-black/60`).

## Typography
- **Montserrat** for headings: always uppercase, with wide letter-spacing (`font-heading`).
- **Inter** for body text (`font-sans`, the default).
- Both are loaded with `next/font/google` in `app/layout.tsx`.

## Style
- Clean and minimal, with lots of white space.
- Large product photos (3:4 ratio).
- Mobile first: write base styles for phones, then add `md:` / `lg:` overrides.

## Content and originality
- Never copy other brands' logos, photos or text. All copy, imagery and branding must be original to AH Originals.
- Content pages in `data/pages.ts` are DRAFTS for the owner to review. Mark anything that is the owner's decision or detail as `[[...]]` (shown highlighted; the page is `noindex` and left out of the sitemap until none remain). Use `{tokens}` (`lib/content.ts`) for values from `data/site.ts` instead of typing them, `[text](/path)` for links. Never state a policy as fact unless it's how the site actually works; don't invent legal claims. `npm run check:content` lists what's left.

## SEO
- Root metadata in `app/layout.tsx`: `metadataBase` from `siteUrl()` (`lib/seo.ts`, env `SITE_URL`), title template `%s | AH Originals`. Pages set a plain `title` (no brand suffix), a `description` (use `describe()` + `promiseLine()`), and `alternates.canonical`. Private pages (cart, checkout, wishlist, account, search, admin) are `noindex`.
- Don't set `openGraph.title/description` in the root, and if a page sets `openGraph`, include what it needs (it replaces the parent's).
- `app/sitemap.ts` and `app/robots.ts` are generated from the catalogue. Structured data uses `jsonLd()` (escapes `<`): product + breadcrumbs on product pages, store + search on the home page.
- Share images: `opengraph-image.tsx` at the root, `[category]` and `product/[slug]`, built with `brandCard()` in `lib/og.tsx` (Montserrat from `assets/fonts`, OFL). Logo: `components/Logo.tsx` (`public/logo-black.png` on light backgrounds, `logo-white.png` on dark); used in the header, mobile menu, footer and admin. Favicon and home-screen icon: `public/icon.png`, set by `icons` in `app/layout.tsx`.
- Placeholder images are original garment silhouettes. Real product photos go in `public/products/` and replace the placeholder `src` in each product's `images`.

## Structure
- `data/`: site settings, collections, home content, info pages, size charts, shipping; seed files for categories and products
- `lib/`: types, catalog (server queries), product-utils (pure helpers), size systems, formatting, navigation, checkout rules, orders, order types, `supabase/server.ts`, `admin/` (auth, data, actions, product-input)
- `supabase/schema.sql`: database schema, functions, security, storage buckets
- `docs/`: owner guides: `SUPABASE_SETUP.md`, `EMAIL_SETUP.md`, `CONTENT_AND_SEO.md`
- `scripts/`: placeholder image generator, seed-data checker, content checker (`npm run check:content`), `seed.mts` (`npm run seed`)
- `components/`: ShopShell, layout pieces, product card/listing, cart and wishlist contexts, `useProducts`, `admin/`
- `app/(shop)/`: home, `[category]`, `[category]/[type]`, `shop/[type]`, `collections/[slug]`, `new-in`, `sale`, `product/[slug]`, `search`, `wishlist`, `cart`, `checkout`, `checkout/thank-you`, `track-order`, `account`, `pages/[slug]`
- `app/`: also `sitemap.ts`, `robots.ts`, `opengraph-image.tsx`
- `app/admin/`: `login`, `(panel)/` dashboard, `products` (list, new, `[id]`), `categories`, `orders` (list, `[id]`)
- `app/api/`: `orders` (POST), `products` (GET live product data)
