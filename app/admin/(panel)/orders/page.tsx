import { adminPage } from "@/lib/admin/auth";
import Link from "next/link";
import { ORDERS_PER_PAGE, listOrders, statusCounts } from "@/lib/admin/data";
import { formatPKR } from "@/lib/format";
import { ORDER_STATUSES, STATUS_LABELS, isOrderStatus } from "@/lib/order-types";
import StatusSelect from "@/components/admin/StatusSelect";
import { h1, input } from "@/components/admin/ui";
import { formatDate } from "@/components/admin/format";

type Props = { searchParams: Promise<{ status?: string; q?: string; page?: string }> };

export default async function AdminOrdersPage({ searchParams }: Props) {
  if (!(await adminPage())) return null;
  const sp = await searchParams;
  const status = isOrderStatus(sp.status) ? sp.status : undefined;
  const q = sp.q ?? "";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const [{ orders, total }, counts] = await Promise.all([listOrders({ status, q, page }), statusCounts()]);
  const pages = Math.max(1, Math.ceil(total / ORDERS_PER_PAGE));
  const all = Object.values(counts).reduce((a, b) => a + b, 0);

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { status, q: q || undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <h1 className={h1}>Orders</h1>

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2 text-sm">
        <Link href={href({ status: undefined, page: undefined })} className={`border px-3 py-1.5 ${!status ? "border-ink" : "border-black/15 text-black/60 hover:text-ink"}`}>
          All ({all})
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={href({ status: s, page: undefined })} className={`border px-3 py-1.5 ${status === s ? "border-ink" : "border-black/15 text-black/60 hover:text-ink"}`}>
            {STATUS_LABELS[s]} ({counts[s]})
          </Link>
        ))}
      </nav>

      <form className="mt-4 flex gap-2" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="Order number, name or mobile" className={`${input} max-w-xs`} aria-label="Search orders" />
        <button className="border border-black/20 px-4 text-sm hover:border-ink">Search</button>
      </form>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left text-xs text-black/50">
              <th className="py-2 pr-3 font-medium">Order</th>
              <th className="px-3 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Customer</th>
              <th className="px-3 py-2 font-medium">City</th>
              <th className="px-3 py-2 font-medium">Payment</th>
              <th className="px-3 py-2 text-right font-medium">Total</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-black/5 align-top hover:bg-sand/30">
                <td className="py-3 pr-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-medium underline-offset-2 hover:underline">
                    {o.order_number}
                  </Link>
                  <span className="block text-xs text-black/50">
                    {o.order_items.reduce((n, i) => n + i.quantity, 0)} items
                  </span>
                </td>
                <td className="px-3 py-3 text-black/70">{formatDate(o.created_at)}</td>
                <td className="px-3 py-3">
                  {o.customer_name}
                  <span className="block text-xs text-black/50">{o.mobile}</span>
                </td>
                <td className="px-3 py-3 text-black/70">{o.city}</td>
                <td className="px-3 py-3 text-black/70">
                  {o.payment_method === "cod" ? "Cash on Delivery" : `Transfer (${o.transfer_via})`}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">{formatPKR(o.total)}</td>
                <td className="px-3 py-3">
                  <StatusSelect orderId={o.id} orderNumber={o.order_number} status={o.status} compact />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="py-10 text-sm text-black/60">No orders{status || q ? " match" : " yet"}.</p>}
      </div>

      {pages > 1 && (
        <div className="mt-6 flex items-center gap-4 text-sm">
          {page > 1 && <Link href={href({ page: String(page - 1) })} className="underline underline-offset-2">← Newer</Link>}
          <span className="text-black/50">Page {page} of {pages}</span>
          {page < pages && <Link href={href({ page: String(page + 1) })} className="underline underline-offset-2">Older →</Link>}
        </div>
      )}
    </div>
  );
}
