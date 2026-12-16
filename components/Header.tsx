import {
  collectionsForCategory,
  mainNav,
  subcategoriesWithProducts,
} from "@/lib/navigation";
import HeaderClient, { type HeaderNavItem } from "./HeaderClient";

// Builds the menu from data on the server, then hands it to the interactive header.
export default async function Header() {
  const nav: HeaderNavItem[] = await Promise.all(
    (await mainNav()).map(async (item) => ({
      label: item.label,
      href: item.href,
      sale: item.sale,
      mega: item.category
        ? {
            description: item.category.description,
            subcategories: (await subcategoriesWithProducts(item.category)).map((s) => ({
              name: s.name,
              href: `/${item.category!.slug}/${s.slug}`,
            })),
            collections: (await collectionsForCategory(item.category)).map((c) => ({
              name: c.name,
              href: `/collections/${c.slug}`,
            })),
          }
        : undefined,
    })),
  );

  return <HeaderClient nav={nav} />;
}
