import { adminPage } from "@/lib/admin/auth";
import { listProducts, loadCategories } from "@/lib/admin/data";
import CategoryManager from "@/components/admin/CategoryManager";
import { h1 } from "@/components/admin/ui";

export default async function AdminCategoriesPage() {
  if (!(await adminPage())) return null;
  const [categories, products] = await Promise.all([loadCategories(), listProducts()]);
  const productCounts: Record<string, number> = {};
  const typeCounts: Record<string, number> = {};
  for (const p of products) {
    productCounts[p.category_slug] = (productCounts[p.category_slug] ?? 0) + 1;
    const k = `${p.category_slug}/${p.type}`;
    typeCounts[k] = (typeCounts[k] ?? 0) + 1;
  }

  return (
    <div className="max-w-4xl">
      <h1 className={h1}>Categories</h1>
      <p className="mt-2 text-sm text-black/60">
        Categories that are on appear in the menu, footer and shop. Switch one off to hide it and its products.
        The order here is the order in the menu.
      </p>
      <div className="mt-6">
        <CategoryManager categories={categories} productCounts={productCounts} typeCounts={typeCounts} />
      </div>
    </div>
  );
}
