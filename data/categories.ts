// SEED DATA for categories. Once Supabase is connected, categories are managed
// in the admin panel (/admin/categories) and this file is only used by
// `npm run seed` and as a fallback when Supabase isn't set up yet.
// Read categories through lib/catalog.ts, never from here.

import type { Category } from "@/lib/types";

export const categories: Category[] = [
  {
    slug: "men",
    name: "Men",
    description: "Everyday essentials, from tracksuits to denim.",
    active: true,
    subcategories: [
      { slug: "tracksuits", name: "Tracksuits" },
      { slug: "hoodies", name: "Hoodies" },
      { slug: "t-shirts", name: "T-Shirts" },
      { slug: "jeans", name: "Jeans" },
      { slug: "joggers", name: "Joggers" },
    ],
  },
  {
    slug: "women",
    name: "Women",
    description: "Easy silhouettes in soft fabrics for every season.",
    active: true,
    subcategories: [
      { slug: "tracksuits", name: "Tracksuits" },
      { slug: "hoodies", name: "Hoodies" },
      { slug: "t-shirts", name: "T-Shirts" },
      { slug: "jeans", name: "Jeans" },
      { slug: "joggers", name: "Joggers" },
      { slug: "dresses", name: "Dresses" },
    ],
  },
  {
    slug: "kids",
    name: "Kids",
    description: "Comfortable, durable clothing for ages 2 to 14.",
    active: true,
    subcategories: [
      { slug: "sets", name: "Sets" },
      { slug: "hoodies", name: "Hoodies" },
      { slug: "joggers", name: "Joggers" },
    ],
  },
  {
    slug: "footwear",
    name: "Footwear",
    description: "Shoes for men, women and kids.",
    active: false,
    subcategories: [{ slug: "sneakers", name: "Sneakers" }],
  },
  {
    slug: "accessories",
    name: "Accessories",
    description: "Bags, belts, scarves and more.",
    active: false,
    subcategories: [{ slug: "bags", name: "Bags" }],
  },
];
