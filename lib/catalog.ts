// SERVER ONLY. Catalogue access layer: every page gets products and
// categories through these functions, never from data/* directly.
//
// Source: Supabase (when SUPABASE_URL and SUPABASE_SECRET_KEY are set in
// .env.local). Without them the site falls back to the sample seed files in
// data/, so it still runs before Supabase is set up.
//
// Results are cached (tag "catalog"). The admin panel refreshes the cache
// after every change, and new orders refresh it so stock stays current.
// Browser components use lib/product-utils.ts for per-product helpers.

import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { supabase, supabaseConfigured } from "./supabase/server";
import { completeProduct, isOnSale, discountPercent, isSoldOut } from "./product-utils";
import type { Badge, Category, Fit, Gender, Product, ProductSeed } from "./types";
import type { SizeSystemKey } from "./sizes";

export * from "./product-utils";

export const CATALOG_TAG = "catalog";

interface Catalog {
  categories: Category[]; // all, including inactive ones (in display order)
  products: Product[]; // published products, in all categories
}

// ---------- loading ----------

export interface ProductRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  category_slug: string;
  type: string;
  gender: Gender;
  fit: Fit;
  price: number;
  sale_price: number | null;
  size_system: SizeSystemKey;
  colours: { name: string; hex: string }[];
  details: string[];
  fabric: string;
  care: string[];
  collections: string[];
  complete_the_look: string[];
  is_new: boolean;
  best_seller_rank: number | null;
  published: boolean;
  created_at: string;
  updated_at: string;
  product_variants: { colour: string; size: string; stock: number }[];
  product_images: { id: string; url: string; alt: string; colour: string; sort_order: number; storage_path: string | null }[];
}

export const PRODUCT_SELECT =
  "*, product_variants(colour, size, stock), product_images(id, url, alt, colour, sort_order, storage_path)";

const PAGE = 1000; // Supabase returns at most 1000 rows per request

export function rowToSeed(r: ProductRow): ProductSeed {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    category: r.category_slug,
    type: r.type,
    gender: r.gender,
    fit: r.fit,
    price: r.price,
    salePrice: r.sale_price ?? undefined,
    details: r.details,
    fabric: r.fabric,
    care: r.care,
    completeTheLook: r.complete_the_look.length ? r.complete_the_look : undefined,
    colours: r.colours,
    sizeSystem: r.size_system,
    variants: r.product_variants.map(({ colour, size, stock }) => ({ colour, size, stock })),
    badges: (r.is_new ? ["New"] : []) as Badge[],
    images: [...r.product_images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((i) => ({ src: i.url, alt: i.alt, colour: i.colour })),
    collections: r.collections,
    createdAt: r.created_at,
    bestSellerRank: r.best_seller_rank ?? undefined,
  };
}

export async function loadCategoriesFromDb(): Promise<Category[]> {
  const db = supabase();
  const [cats, subs] = await Promise.all([
    db.from("categories").select("slug, name, description, active").order("sort_order").order("name"),
    db.from("subcategories").select("category_slug, slug, name").order("sort_order").order("name"),
  ]);
  if (cats.error) throw cats.error;
  if (subs.error) throw subs.error;
  return cats.data.map((c) => ({
    ...c,
    subcategories: subs.data
      .filter((s) => s.category_slug === c.slug)
      .map(({ slug, name }) => ({ slug, name })),
  }));
}

async function loadFromDb(): Promise<Catalog> {
  const db = supabase();
  const categories = await loadCategoriesFromDb();
  const rows: ProductRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("published", true)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data as ProductRow[]));
    if (data.length < PAGE) break;
  }
  return { categories, products: rows.map((r) => completeProduct(rowToSeed(r), categories)) };
}

async function loadFromSeed(): Promise<Catalog> {
  const [{ categories }, { products }] = await Promise.all([
    import("@/data/categories"),
    import("@/data/products"),
  ]);
  return { categories, products: products.map((p) => completeProduct(p, categories)) };
}

const loadCached = unstable_cache(loadFromDb, ["catalog-v1"], {
  tags: [CATALOG_TAG],
  revalidate: 300, // also picks up edits made directly in the Supabase dashboard
});

// One load per request, shared by the header, footer and page.
const getCatalog = cache(async (): Promise<Catalog> => {
  if (!supabaseConfigured()) return loadFromSeed();
  return loadCached();
});

// ---------- categories ----------

export const allCategories = async () => (await getCatalog()).categories;

export const activeCategories = async () =>
  (await allCategories()).filter((c) => c.active);

// Any category, live or not (the home page shows inactive ones as "Coming soon")
export const getCategory = async (slug: string) =>
  (await allCategories()).find((c) => c.slug === slug);

export const getActiveCategory = async (slug: string) =>
  (await activeCategories()).find((c) => c.slug === slug);

// ---------- product queries ----------

// Products whose category is live. Everything customers browse uses this.
export async function shoppableProducts(): Promise<Product[]> {
  const { categories, products } = await getCatalog();
  const live = new Set(categories.filter((c) => c.active).map((c) => c.slug));
  return products.filter((p) => live.has(p.category));
}

export const getShoppableProduct = async (slug: string) =>
  (await shoppableProducts()).find((p) => p.slug === slug);

export async function getProductsBySlugs(slugs: string[]): Promise<Product[]> {
  const wanted = new Set(slugs);
  return (await shoppableProducts()).filter((p) => wanted.has(p.slug));
}

export const getProductsByCategory = async (category: string) =>
  (await shoppableProducts()).filter((p) => p.category === category);

export const getProductsByType = async (category: string, type: string) =>
  (await getProductsByCategory(category)).filter((p) => p.type === type);

// One product type across every live category, e.g. all tracksuits.
export const getProductsByTypeAllCategories = async (type: string) =>
  (await shoppableProducts()).filter((p) => p.type === type);

export const getBestSellers = async (limit = 8) =>
  (await shoppableProducts())
    .filter((p) => p.bestSellerRank !== undefined && !isSoldOut(p))
    .sort((a, b) => a.bestSellerRank! - b.bestSellerRank!)
    .slice(0, limit);

export const getProductsByCollection = async (collection: string) =>
  (await shoppableProducts()).filter((p) => p.collections?.includes(collection));

export const getNewIn = async () =>
  (await shoppableProducts()).filter((p) => p.badges.includes("New"));

export const getSale = async () => (await shoppableProducts()).filter(isOnSale);

// Biggest real discount in the sale, as a whole percentage (rounded down,
// so banners never overstate it). 0 when nothing is on sale.
export async function maxDiscountPercent(): Promise<number> {
  return Math.max(0, ...(await getSale()).map(discountPercent));
}

export async function searchProducts(query: string): Promise<Product[]> {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return (await shoppableProducts()).filter((p) => {
    const text = [
      p.name,
      p.description,
      p.categoryName,
      p.typeName,
      p.gender,
      p.fit,
      ...p.colours.map((c) => c.name),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

// ---------- recommendations ----------

// Which product types go together, for "Complete the Look".
const PAIRS: Record<string, string[]> = {
  hoodies: ["joggers", "jeans", "t-shirts"],
  "t-shirts": ["jeans", "joggers", "hoodies"],
  jeans: ["t-shirts", "hoodies"],
  joggers: ["hoodies", "t-shirts"],
  tracksuits: ["t-shirts", "hoodies"],
  dresses: ["hoodies", "t-shirts"],
  sets: ["hoodies", "joggers"],
};

const inStockFirst = (a: Product, b: Product) =>
  Number(isSoldOut(a)) - Number(isSoldOut(b)) ||
  (a.bestSellerRank ?? Infinity) - (b.bestSellerRank ?? Infinity);

// Hand-picked slugs win; otherwise complementary types from the same department.
export async function getCompleteTheLook(p: Product, limit = 4): Promise<Product[]> {
  const all = await shoppableProducts();
  if (p.completeTheLook?.length) {
    return p.completeTheLook
      .map((slug) => all.find((x) => x.slug === slug))
      .filter((x): x is Product => x !== undefined)
      .slice(0, limit);
  }
  const types = PAIRS[p.type] ?? [];
  const pool = all.filter(
    (x) => x.category === p.category && x.slug !== p.slug && types.includes(x.type) && !isSoldOut(x),
  );
  // One per type first (in pairing order), then fill with the rest
  const picked: Product[] = [];
  for (const t of types) {
    const best = pool.filter((x) => x.type === t).sort(inStockFirst)[0];
    if (best) picked.push(best);
  }
  for (const x of pool.sort(inStockFirst)) if (!picked.includes(x)) picked.push(x);
  return picked.slice(0, limit);
}

// Same type first (across departments for kids/adults alike), then same department.
export async function getYouMayAlsoLike(p: Product, exclude: Product[] = [], limit = 8): Promise<Product[]> {
  const skip = new Set([p.slug, ...exclude.map((x) => x.slug)]);
  const all = (await shoppableProducts()).filter((x) => !skip.has(x.slug) && !isSoldOut(x));
  const score = (x: Product) =>
    x.type === p.type && x.category === p.category ? 0 : x.category === p.category ? 1 : x.type === p.type ? 2 : 3;
  return all
    .sort((a, b) => score(a) - score(b) || inStockFirst(a, b))
    .filter((x) => score(x) < 3)
    .slice(0, limit);
}
