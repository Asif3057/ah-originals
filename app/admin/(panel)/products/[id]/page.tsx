import { adminPage } from "@/lib/admin/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { collections } from "@/data/collections";
import { getProductRow, loadCategories } from "@/lib/admin/data";
import type { ProductRow } from "@/lib/catalog";
import ProductForm, { type ProductFormInitial } from "@/components/admin/ProductForm";
import PhotoManager from "@/components/admin/PhotoManager";
import { h1 } from "@/components/admin/ui";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string }>;
};

function toInitial(p: ProductRow): ProductFormInitial {
  const stock: ProductFormInitial["stock"] = {};
  for (const v of p.product_variants) (stock[v.colour] ??= {})[v.size] = v.stock;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    category: p.category_slug,
    type: p.type,
    gender: p.gender,
    fit: p.fit,
    price: String(p.price),
    salePrice: p.sale_price ? String(p.sale_price) : "",
    sizeSystem: p.size_system,
    colours: p.colours,
    stock,
    details: p.details.join("\n"),
    fabric: p.fabric,
    care: p.care.join("\n"),
    collections: p.collections,
    completeTheLook: p.complete_the_look.join(", "),
    isNew: p.is_new,
    published: p.published,
    bestSellerRank: p.best_seller_rank ? String(p.best_seller_rank) : "",
  };
}

export default async function EditProductPage({ params, searchParams }: Props) {
  if (!(await adminPage())) return null;
  const { id } = await params;
  const { created, saved } = await searchParams;
  const [product, categories] = await Promise.all([getProductRow(id), loadCategories()]);
  if (!product) notFound();

  const images = [...product.product_images]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(({ id, url, colour }) => ({ id, url, colour }));

  return (
    <div className="max-w-5xl">
      <Link href="/admin/products" className="text-xs text-black/60 hover:text-ink">
        ← Products
      </Link>
      <h1 className={`${h1} mt-2`}>{product.name}</h1>

      {(created || saved) && (
        <p role="status" className="mt-4 border border-black/10 bg-sand/50 px-4 py-3 text-sm">
          {created ? "✓ Product created. Now add its photos below." : "✓ Saved. The shop is updated."}
        </p>
      )}

      <div className="mt-6 space-y-6">
        <PhotoManager productId={product.id} colours={product.colours} images={images} />
        {/* key: a fresh form (and fresh stock figures) after every save */}
        <ProductForm key={product.updated_at} initial={toInitial(product)} categories={categories} collections={collections} />
      </div>
    </div>
  );
}
