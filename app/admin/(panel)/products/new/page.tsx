import { adminPage } from "@/lib/admin/auth";
import Link from "next/link";
import { collections } from "@/data/collections";
import { loadCategories } from "@/lib/admin/data";
import ProductForm from "@/components/admin/ProductForm";
import { h1 } from "@/components/admin/ui";

export default async function NewProductPage() {
  if (!(await adminPage())) return null;
  const categories = await loadCategories();
  const first = categories.find((c) => c.subcategories.length > 0);

  return (
    <div className="max-w-5xl">
      <Link href="/admin/products" className="text-xs text-black/60 hover:text-ink">
        ← Products
      </Link>
      <h1 className={`${h1} mt-2`}>Add product</h1>
      <p className="mt-2 text-sm text-black/60">Fill in the details, then save. You can add photos straight after.</p>
      <div className="mt-6">
        <ProductForm
          categories={categories}
          collections={collections}
          initial={{
            name: "",
            slug: "",
            description: "",
            category: first?.slug ?? "",
            type: first?.subcategories[0]?.slug ?? "",
            gender: "unisex",
            fit: "Regular",
            price: "",
            salePrice: "",
            sizeSystem: "adult",
            colours: [],
            stock: {},
            details: "",
            fabric: "",
            care: "",
            collections: [],
            completeTheLook: "",
            isNew: true,
            published: true,
            bestSellerRank: "",
          }}
        />
      </div>
    </div>
  );
}
