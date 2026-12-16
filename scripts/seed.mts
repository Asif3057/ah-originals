// Loads the sample categories and products (data/categories.ts and
// data/products.ts) into your Supabase database.
//
//   npm run seed
//
// Safe to run more than once: categories and types that already exist are
// left as they are, and products whose URL name already exists are skipped,
// so it never overwrites changes made in the admin panel.
// Reads SUPABASE_URL and SUPABASE_SECRET_KEY from .env.local.

import { createClient } from "@supabase/supabase-js";
import { categories } from "../data/categories.ts";
import { products } from "../data/products.ts";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

function check<T extends { error: unknown }>(res: T, what: string): T {
  if (res.error) {
    console.error(`Failed: ${what}`, res.error);
    process.exit(1);
  }
  return res;
}

// Categories and types (ignoreDuplicates: existing rows are not changed)
check(
  await db.from("categories").upsert(
    categories.map((c, i) => ({
      slug: c.slug,
      name: c.name,
      description: c.description,
      active: c.active,
      sort_order: i + 1,
    })),
    { onConflict: "slug", ignoreDuplicates: true },
  ),
  "categories",
);
check(
  await db.from("subcategories").upsert(
    categories.flatMap((c) =>
      c.subcategories.map((s, i) => ({ category_slug: c.slug, slug: s.slug, name: s.name, sort_order: i + 1 })),
    ),
    { onConflict: "category_slug,slug", ignoreDuplicates: true },
  ),
  "subcategories",
);
console.log(`Categories: ${categories.length} checked`);

const { data: existing } = check(await db.from("products").select("slug"), "existing products");
const have = new Set((existing ?? []).map((p) => p.slug as string));

let added = 0;
for (const p of products) {
  if (have.has(p.slug)) continue;
  const { data } = check(
    await db.rpc("admin_save_product", {
      p: {
        slug: p.slug,
        name: p.name,
        description: p.description,
        category: p.category,
        type: p.type,
        gender: p.gender,
        fit: p.fit,
        price: p.price,
        salePrice: p.salePrice ?? null,
        sizeSystem: p.sizeSystem,
        colours: p.colours,
        variants: p.variants,
        details: p.details,
        fabric: p.fabric,
        care: p.care,
        collections: p.collections ?? [],
        completeTheLook: p.completeTheLook ?? [],
        isNew: p.badges.includes("New"),
        published: true,
        bestSellerRank: p.bestSellerRank ?? null,
      },
    }),
    `product ${p.slug}`,
  );
  const id = (data as { id: string }).id;
  // Keep the sample "date added" so Newest sorting looks right
  check(await db.from("products").update({ created_at: `${p.createdAt}T09:00:00+05:00` }).eq("id", id), `date ${p.slug}`);
  check(
    await db.from("product_images").insert(
      p.images.map((img, i) => ({ product_id: id, colour: img.colour, url: img.src, alt: img.alt, sort_order: i })),
    ),
    `images ${p.slug}`,
  );
  added++;
}
console.log(`Products: ${added} added, ${products.length - added} already there`);
console.log("Done. Restart the site (npm run dev) to see the database products.");
