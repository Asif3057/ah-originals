import { adminPage } from "@/lib/admin/auth";
import Link from "next/link";
import { listProducts, loadCategories } from "@/lib/admin/data";
import { formatPKR } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/product-utils";
import { btn, h1, input } from "@/components/admin/ui";

type Props = { searchParams: Promise<{ q?: string; category?: string; show?: string }> };

export default async function AdminProductsPage({ searchParams }: Props) {
  if (!(await adminPage())) return null;
  const { q = "", category = "", show = "" } = await searchParams;
  const [rows, categories] = await Promise.all([listProducts(), loadCategories()]);
  const catName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;
  const typeName = (cat: string, type: string) =>
    categories.find((c) => c.slug === cat)?.subcategories.find((s) => s.slug === type)?.name ?? type;

  const term = q.trim().toLowerCase();
  const products = rows
    .map((p) => ({ ...p, total: p.product_variants.reduce((n, v) => n + v.stock, 0) }))
    .filter((p) => !term || p.name.toLowerCase().includes(term) || p.slug.includes(term))
    .filter((p) => !category || p.category_slug === category)
    .filter((p) =>
      show === "drafts" ? !p.published : show === "out" ? p.total === 0 : show === "low" ? p.total > 0 && p.total <= LOW_STOCK_THRESHOLD : true,
    );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={h1}>Products</h1>
        <Link href="/admin/products/new" className={btn}>
          + Add product
        </Link>
      </div>

      <form className="mt-6 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search by name" className={`${input} max-w-xs`} aria-label="Search products" />
        <select name="category" defaultValue={category} className={`${input} w-auto`} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="show" defaultValue={show} className={`${input} w-auto`} aria-label="Show">
          <option value="">All products</option>
          <option value="low">Low stock</option>
          <option value="out">Sold out</option>
          <option value="drafts">Hidden drafts</option>
        </select>
        <button className="border border-black/20 px-4 text-sm hover:border-ink">Filter</button>
      </form>

      <p className="mt-4 text-xs text-black/50">
        {products.length} of {rows.length} products
      </p>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left text-xs text-black/50">
              <th className="py-2 pr-3 font-medium">Product</th>
              <th className="px-3 py-2 font-medium">Category</th>
              <th className="px-3 py-2 text-right font-medium">Price</th>
              <th className="px-3 py-2 text-right font-medium">Stock</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const img = [...p.product_images].sort((a, b) => a.sort_order - b.sort_order)[0];
              const live = p.published && categories.find((c) => c.slug === p.category_slug)?.active;
              return (
                <tr key={p.id} className="border-b border-black/5 hover:bg-sand/30">
                  <td className="py-2 pr-3">
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                      <span className="block h-14 w-11 shrink-0 overflow-hidden bg-sand">
                        {img && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={img.url} alt="" className="h-full w-full object-cover" />
                        )}
                      </span>
                      <span>
                        <span className="font-medium hover:underline">{p.name}</span>
                        <span className="block text-xs text-black/50">{p.colours.map((c) => c.name).join(", ")}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-black/70">
                    {catName(p.category_slug)} · {typeName(p.category_slug, p.type)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {p.sale_price ? (
                      <>
                        <span className="text-sale">{formatPKR(p.sale_price)}</span>{" "}
                        <span className="text-xs text-black/40 line-through">{formatPKR(p.price)}</span>
                      </>
                    ) : (
                      formatPKR(p.price)
                    )}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {p.total === 0 ? (
                      <span className="font-medium">Sold out</span>
                    ) : p.total <= LOW_STOCK_THRESHOLD ? (
                      <span className="text-brown">{p.total} (low)</span>
                    ) : (
                      p.total
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {!p.published ? (
                      <span className="text-black/50">Hidden draft</span>
                    ) : live ? (
                      "In shop"
                    ) : (
                      <span className="text-black/50">Category off</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {products.length === 0 && <p className="py-10 text-sm text-black/60">No products match.</p>}
      </div>
    </div>
  );
}
