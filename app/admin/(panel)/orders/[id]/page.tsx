import { adminPage } from "@/lib/admin/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder } from "@/lib/admin/data";
import { formatPKR } from "@/lib/format";
import { SCREENSHOT_BUCKET, supabase } from "@/lib/supabase/server";
import { TRANSFER_OPTIONS } from "@/lib/checkout";
import StatusSelect from "@/components/admin/StatusSelect";
import TrackingForm from "@/components/admin/TrackingForm";
import { card, h1 } from "@/components/admin/ui";
import { formatDate } from "@/components/admin/format";

type Props = { params: Promise<{ id: string }> };

export default async function AdminOrderPage({ params }: Props) {
  if (!(await adminPage())) return null;
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  // Private screenshot: a link that works for 10 minutes
  let screenshotUrl: string | null = null;
  if (order.screenshot_path) {
    const { data } = await supabase().storage.from(SCREENSHOT_BUCKET).createSignedUrl(order.screenshot_path, 600);
    screenshotUrl = data?.signedUrl ?? null;
  }
  const via = TRANSFER_OPTIONS.find((t) => t.key === order.transfer_via)?.label ?? order.transfer_via;
  const waNumber = order.mobile.replace(/^0/, "92");

  return (
    <div className="max-w-5xl">
      <Link href="/admin/orders" className="text-xs text-black/60 hover:text-ink">
        ← Orders
      </Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={h1}>{order.order_number}</h1>
          <p className="mt-1 text-sm text-black/60">Placed {formatDate(order.created_at)}</p>
        </div>
        <div>
          <p className="mb-1 text-xs text-black/60">Status</p>
          <StatusSelect orderId={order.id} orderNumber={order.order_number} status={order.status} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={card}>
          <h2 className="text-sm font-semibold">Items</h2>
          <ul className="mt-3 divide-y divide-black/5">
            {order.order_items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                <div>
                  {i.product_id ? (
                    <Link href={`/admin/products/${i.product_id}`} className="font-medium hover:underline">
                      {i.product_name}
                    </Link>
                  ) : (
                    <span className="font-medium">{i.product_name}</span>
                  )}
                  <p className="text-xs text-black/60">
                    {i.colour} · {i.size} · Qty {i.quantity} × {formatPKR(i.unit_price)}
                  </p>
                </div>
                <span className="tabular-nums">{formatPKR(i.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-black/10 pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-black/60">Subtotal</dt><dd className="tabular-nums">{formatPKR(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-black/60">Delivery</dt><dd className="tabular-nums">{order.shipping === 0 ? "Free" : formatPKR(order.shipping)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatPKR(order.total)}</dd></div>
          </dl>
        </section>

        <div className="space-y-6">
          <section className={card}>
            <h2 className="text-sm font-semibold">Customer</h2>
            <p className="mt-3 text-sm">{order.customer_name}</p>
            <p className="text-sm">
              <a href={`tel:${order.mobile}`} className="underline underline-offset-2">{order.mobile}</a>
              {" · "}
              <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" className="underline underline-offset-2">WhatsApp</a>
            </p>
            {order.email && <p className="text-sm text-black/70">{order.email}</p>}
            <h3 className="mt-4 text-xs font-medium text-black/60">Deliver to</h3>
            <p className="mt-1 text-sm whitespace-pre-line">{order.address}</p>
            {order.landmark && <p className="text-sm text-black/70">Landmark: {order.landmark}</p>}
            <p className="text-sm font-medium">{order.city}</p>
          </section>

          <section className={card}>
            <h2 className="text-sm font-semibold">Delivery tracking</h2>
            <p className="mt-1 text-xs text-black/50">Add these when you ship. The customer sees them on the Track Order page.</p>
            <TrackingForm orderId={order.id} courier={order.courier ?? ""} trackingNumber={order.tracking_number ?? ""} />
            <dl className="mt-4 space-y-1 border-t border-black/10 pt-3 text-xs text-black/60">
              {(
                [
                  ["Confirmed", order.confirmed_at],
                  ["Shipped", order.shipped_at],
                  ["Delivered", order.delivered_at],
                  ["Cancelled", order.cancelled_at],
                ] as const
              )
                .filter(([, at]) => at)
                .map(([what, at]) => (
                  <div key={what} className="flex justify-between">
                    <dt>{what}</dt>
                    <dd>{formatDate(at!)}</dd>
                  </div>
                ))}
            </dl>
          </section>

          <section className={card}>
            <h2 className="text-sm font-semibold">Payment</h2>
            {order.payment_method === "cod" ? (
              <p className="mt-3 text-sm">Cash on Delivery: collect {formatPKR(order.total)}</p>
            ) : (
              <>
                <p className="mt-3 text-sm">
                  Transfer by {via}. Check the payment arrived before confirming.
                </p>
                {screenshotUrl ? (
                  <a href={screenshotUrl} target="_blank" rel="noreferrer" className="mt-3 block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={screenshotUrl} alt="Payment screenshot" className="max-h-96 border border-black/10" />
                    <span className="mt-1 block text-xs text-black/60 underline">Open full size</span>
                  </a>
                ) : (
                  <p className="mt-2 text-xs text-black/60">No screenshot found.</p>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
