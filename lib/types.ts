// Catalogue model. In the database (supabase/schema.sql) this is:
//   categories + subcategories
//   products          (scalar fields, colours as JSON)
//   product_variants  (product_id, colour, size, stock)
//   product_images    (product_id, colour, url, alt, sort_order)
// Prices are whole PKR (integers).

import type { SizeSystemKey } from "./sizes";

export const GENDERS = ["men", "women", "boys", "girls", "unisex"] as const;
export type Gender = (typeof GENDERS)[number];

// Fit tags. To add one, add it here (the admin panel picks it up).
export const FITS = ["Regular", "Slim", "Relaxed", "Oversized", "Straight", "Wide-Leg"] as const;
export type Fit = (typeof FITS)[number];

export type Badge = "New" | "Low Stock";

export interface ProductColour {
  name: string; // shown to customers, e.g. "Charcoal"
  hex: string; // swatch colour, e.g. "#36454F"
}

export interface SizeStock {
  size: string; // must belong to the product's size system
  stock: number; // units available; 0 = sold out in this size
}

// Stock for one colour in one size
export interface Variant {
  colour: string; // matches a ProductColour.name
  size: string;
  stock: number;
}

export interface ProductImageData {
  src: string; // path under /public or a full URL
  alt: string;
  colour: string; // matches a ProductColour.name
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string; // Category.slug: men | women | kids | ...
  type: string; // Subcategory.slug within that category: hoodies, jeans, ...
  gender: Gender;
  fit: Fit;
  price: number; // PKR
  salePrice?: number; // PKR; when set the product is on sale
  details: string[]; // bullet points for "Details & Fabric"
  fabric: string; // composition, e.g. "80% cotton, 20% polyester fleece"
  care: string[]; // care instructions
  completeTheLook?: string[]; // optional hand-picked product slugs; otherwise chosen automatically
  colours: ProductColour[];
  sizeSystem: SizeSystemKey;
  variants: Variant[]; // stock per colour and size
  sizes: SizeStock[]; // DERIVED: every size of the system, stock summed over colours
  badges: Badge[];
  images: ProductImageData[];
  collections?: string[]; // Collection slugs
  createdAt: string; // date added, ISO "YYYY-MM-DD"; drives "Newest" sorting
  bestSellerRank?: number; // 1 = top seller. Placeholder until computed from real orders
  categoryName: string; // DERIVED: e.g. "Kids", for labels
  typeName: string; // DERIVED: e.g. "Hoodies", for labels
}

// What the seed file (data/products.ts) holds: a Product without derived fields.
export type ProductSeed = Omit<Product, "sizes" | "categoryName" | "typeName">;

export interface Subcategory {
  slug: string; // used in the URL: /men/hoodies
  name: string;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  active: boolean; // false = hidden from the menu, "Coming soon" on the home page
  subcategories: Subcategory[];
}
