import { collections, type Collection } from "@/data/collections";
import { activeCategories, getProductsByCategory } from "@/lib/catalog";
import type { Category } from "@/lib/types";

export interface NavItem {
  label: string;
  href: string;
  sale?: boolean;
  category?: Category; // present when the item opens a mega menu
}

// Main menu: New In, every live category, then Sale.
// Inactive categories (e.g. Footwear) are left out automatically.
export async function mainNav(): Promise<NavItem[]> {
  return [
    { label: "New In", href: "/new-in" },
    ...(await activeCategories()).map((c) => ({
      label: c.name,
      href: `/${c.slug}`,
      category: c,
    })),
    { label: "Sale", href: "/sale", sale: true },
  ];
}

// Subcategories that actually have products, so the menu never leads to an empty page.
export async function subcategoriesWithProducts(category: Category) {
  const products = await getProductsByCategory(category.slug);
  return category.subcategories.filter((s) =>
    products.some((p) => p.type === s.slug),
  );
}

// Collections that contain at least one product from this category.
export async function collectionsForCategory(category: Category): Promise<Collection[]> {
  const products = await getProductsByCategory(category.slug);
  return collections.filter((col) =>
    products.some((p) => p.collections?.includes(col.slug)),
  );
}
