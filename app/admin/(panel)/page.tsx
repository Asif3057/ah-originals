import { adminPage } from "@/lib/admin/auth";
import Link from "next/link";
import { listOrders, listProducts, loadCategories, statusCounts } from "@/lib/admin/data";
import { formatPKR } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/product-utils";
import { STATUS_LABELS, ORDER_STATUSES } from "@/lib/order-types";
import { card, h1 } from "@/components/admin/ui";
import { formatDate } from "@/components/admin/format";

export default async function AdminDashboard() {
  if (!(await adminPage())) return null;
  const [counts, recent, products, categories] = await Promise.all([
    statusCounts(),
    listOrders({ page: 1 }),
    listProducts(),
    loadCategories(),
  ]);

  const stockOf = (p: (typeof products)[number]) => p.product_variants.reduce((n, v) => n + v.stock, 0);
  const live = products.filter((p) => p.published);
  const soldOut = live.filter((p) => stockOf(p) === 0);
  const low = live.filter((p) => stockOf(p) > 0 && stockOf(p) <= LOW_STOCK_THRESHOLD);
  const noPhotos = live.filter((p) => p.product_images.length === 0);

  return (
    <div>
      <h1 className={h1}>Dashboard</h1>

      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className={`${card} hover:border-ink`}>
            <p className={`text-2xl font-semibold tabular-nums ${s === "pending" && counts[s] > 0 ? "text-brown" : ""}`}>{counts[s]}</p>
            <p className="mt-1 text-xs text-black/60">{STATUS_LABELS[s]} orders</p>
          </Link>
        ))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={card}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Latest orders</h2>
            <Link href="/admin/orders" className="text-xs text-black/60 underline underline-offset-2 hover:text-ink">All orders</Link>
          </div>
          <ul className="mt-3 divide-y divide-black/5">
            {recent.orders.slice(0, 8).map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-sand/30">
                  <span>
                    <span className="font-medium">{o.order_number}</span>
                    <span className="block text-xs text-black/50">{o.customer_name} · {o.city} · {formatDate(o.created_at)}</span>
                  </span>
                  <span className="text-right">
                    <span className="tabular-nums">{formatPKR(o.total)}</span>
                    <span className={`block text-xs ${o.status === "pending" ? "font-medium text-brown" : "text-black/50"}`}>{STATUS_LABELS[o.status]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {recent.orders.length === 0 && <p className="mt-3 text-sm text-black/60">No orders yet.</p>}
        </section>

        <section className={card}>
          <h2 className="text-sm font-semibold">Catalogue</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-black/60">Products in the shop</dt><dd>{live.length}</dd></div>
            <div className="flex justify-between"><dt className="text-black/60">Categories switched on</dt><dd>{categories.filter((c) => c.active).length} of {categories.length}</dd></div>
          </dl>
          <AlertList title="Sold out" items={soldOut} />
          <AlertList title={`Low stock (${LOW_STOCK_THRESHOLD} or fewer)`} items={low} />
          <AlertList title="No photos yet" items={noPhotos} />
          <div className="mt-5 flex flex-wrap gap-3 text-xs">
            <Link href="/admin/products/new" className="underline underline-offset-2 hover:text-brown">+ Add product</Link>
            <Link href="/admin/categories" className="underline underline-offset-2 hover:text-brown">Manage categories</Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function AlertList({ title, items }: { title: string; items: { id: string; name: string }[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-4 border-t border-black/10 pt-3">
      <p className="text-xs font-medium">{title}: {items.length}</p>
      <ul className="mt-1 space-y-0.5 text-sm">
        {items.slice(0, 5).map((p) => (
          <li key={p.id}><Link href={`/admin/products/${p.id}`} className="text-black/70 hover:text-ink hover:underline">{p.name}</Link></li>
        ))}
        {items.length > 5 && <li className="text-xs text-black/50">and {items.length - 5} more</li>}
      </ul>
    </div>
  );
}
