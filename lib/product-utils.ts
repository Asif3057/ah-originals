// Pure helpers for one product: prices, stock, badges, images, labels.
// No data access, so they run anywhere (server pages and browser components).
// Product queries live in lib/catalog.ts (server only).

import { getSizeSystem } from "./sizes";
import type { Badge, Category, Product, ProductImageData, ProductSeed } from "./types";

export const LOW_STOCK_THRESHOLD = 10; // total units across all colours and sizes
export const LOW_SIZE_THRESHOLD = 3; // "Only 2 left" on the product page

export const isOnSale = (p: Product) =>
  p.salePrice !== undefined && p.salePrice < p.price;

// Whole-number discount, rounded down so it's never overstated. 0 if not on sale.
export const discountPercent = (p: Product) =>
  isOnSale(p) ? Math.floor(((p.price - p.salePrice!) / p.price) * 100) : 0;

// "Oversized Fit | Men". Unisex items show the category ("Kids").
export function fitLine(p: Product): string {
  const who =
    p.gender === "unisex"
      ? p.categoryName || "Unisex"
      : p.gender.charAt(0).toUpperCase() + p.gender.slice(1);
  return `${p.fit} Fit | ${who}`;
}

export const currentPrice = (p: Product) =>
  isOnSale(p) ? p.salePrice! : p.price;

export const totalStock = (p: Product) =>
  p.variants.reduce((n, v) => n + v.stock, 0);

export const isSoldOut = (p: Product) => totalStock(p) === 0;

// Stock for one size, all colours together
export const stockForSize = (p: Product, size: string) =>
  p.sizes.find((s) => s.size === size)?.stock ?? 0;

// Stock for one colour in one size: what a customer can actually buy
export const stockFor = (p: Product, colour: string, size: string) =>
  p.variants.find((v) => v.colour === colour && v.size === size)?.stock ?? 0;

// Every size of the product's system, with its stock in the given colour
export const sizesForColour = (p: Product, colour: string) =>
  p.sizes.map((s) => ({ size: s.size, stock: stockFor(p, colour, s.size) }));

export const colourStock = (p: Product, colour: string) =>
  p.variants.reduce((n, v) => n + (v.colour === colour ? v.stock : 0), 0);

// Badges to display: the stored ones, with "Low Stock" kept in step with the
// actual stock (added when stock is low, dropped when it isn't or is sold out).
export function displayBadges(p: Product): Badge[] {
  const total = totalStock(p);
  const low = total > 0 && total <= LOW_STOCK_THRESHOLD;
  const badges = p.badges.filter((b) => b !== "Low Stock");
  return low ? [...badges, "Low Stock"] : badges;
}

export function imagesForColour(p: Product, colour?: string): ProductImageData[] {
  const own = colour ? p.images.filter((i) => i.colour === colour) : [];
  return own.length > 0 ? own : p.images;
}

export const primaryImage = (p: Product, colour?: string) =>
  imagesForColour(p, colour)[0];

// Fills in the derived fields (size totals, category and type names).
export function completeProduct(seed: ProductSeed, categories: Category[]): Product {
  const cat = categories.find((c) => c.slug === seed.category);
  const system = getSizeSystem(seed.sizeSystem);
  const sizes = (system?.sizes ?? []).map((size) => ({
    size,
    stock: seed.variants.reduce((n, v) => n + (v.size === size ? v.stock : 0), 0),
  }));
  return {
    ...seed,
    sizes,
    categoryName: cat?.name ?? seed.category,
    typeName: cat?.subcategories.find((s) => s.slug === seed.type)?.name ?? seed.type,
  };
}
