"use client";

import Link from "next/link";
import { useActionState } from "react";
import { trackOrder, type TrackState, type TrackedOrder } from "@/lib/actions/track-order";
import { formatDay, formatPKR } from "@/lib/format";
import { whatsappHref, externalProps } from "@/data/site";

const field = "mt-1 w-full border border-black/20 px-3 py-3 text-base outline-none focus:border-ink md:text-sm";
const labelCls = "text-xs font-medium";

export default function TrackOrderForm({ initialOrderNumber }: { initialOrderNumber: string }) {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackOrder, { status: "idle" });
  const fieldErr = state.status === "error" ? state.fields : undefined;

  return (
    <>
      <form action={action} className="mt-8 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start" noValidate>
        <label className="block">
          <span className={labelCls}>Order number</span>
          <input
            name="orderNumber"
            defaultValue={initialOrderNumber}
            placeholder="AH-261215-4827"
            autoComplete="off"
            autoCapitalize="characters"
            aria-invalid={Boolean(fieldErr?.orderNumber)}
            className={field}
          />
          {fieldErr?.orderNumber && <span className="mt-1 block text-xs text-ink">⚠ {fieldErr.orderNumber}</span>}
        </label>
        <label className="block">
          <span className={labelCls}>Mobile number</span>
          <input
            name="mobile"
            type="tel"
            inputMode="tel"
            placeholder="0300 1234567"
            autoComplete="tel"
            aria-invalid={Boolean(fieldErr?.mobile)}
            className={field}
          />
          {fieldErr?.mobile && <span className="mt-1 block text-xs text-ink">⚠ {fieldErr.mobile}</span>}
        </label>
        <button
          disabled={pending}
          className="bg-ink px-8 py-[15px] font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase hover:bg-brown disabled:bg-black/40 sm:mt-5"
        >
          {pending ? "Checking…" : "Track"}
        </button>
      </form>

      <div aria-live="polite">
        {state.status === "error" && !state.fields && (
          <p role="alert" className="mt-6 border border-black/15 p-4 text-sm">
            {state.message}
          </p>
        )}
        {state.status === "found" && <OrderStatusView order={state.order} />}
      </div>
    </>
  );
}

const STEPS = [
  { key: "placed", label: "Order placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

const MESSAGES: Record<TrackedOrder["status"], string> = {
  pending: "We've received your order and will confirm it soon.",
  confirmed: "Your order is confirmed and being packed.",
  shipped: "Your order is on its way.",
  delivered: "Your order has been delivered. We hope you love it.",
  cancelled: "This order was cancelled.",
};

function OrderStatusView({ order }: { order: TrackedOrder }) {
  const reached = ["pending", "confirmed", "shipped", "delivered"].indexOf(order.status);
  const dates = [order.placedAt, order.confirmedAt, order.shippedAt, order.deliveredAt];
  const wa = whatsappHref();

  return (
    <section className="mt-10 border-t border-black/10 pt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-heading text-sm font-semibold tracking-[0.15em] uppercase">{order.orderNumber}</h2>
        <p className="text-xs text-black/50">Placed {formatDay(order.placedAt)}</p>
      </div>
      <p className="mt-3 text-sm">{MESSAGES[order.status]}</p>

      {order.status === "cancelled" ? (
        order.cancelledAt && <p className="mt-1 text-xs text-black/50">Cancelled {formatDay(order.cancelledAt)}</p>
      ) : (
        <ol className="mt-6 grid grid-cols-4 gap-1">
          {STEPS.map((s, i) => {
            const done = i <= reached;
            return (
              <li key={s.key} className="text-center" aria-current={i === reached ? "step" : undefined}>
                <div className={`h-1 ${done ? "bg-ink" : "bg-black/10"}`} />
                <p className={`mt-2 text-[11px] sm:text-xs ${done ? "font-medium text-ink" : "text-black/40"}`}>{s.label}</p>
                {done && dates[i] && <p className="text-[10px] text-black/50 sm:text-[11px]">{formatDay(dates[i]!)}</p>}
              </li>
            );
          })}
        </ol>
      )}

      {(order.courier || order.trackingNumber) && order.status !== "cancelled" && (
        <p className="mt-6 bg-sand px-4 py-3 text-sm">
          {order.courier && <>Courier: <span className="font-medium">{order.courier}</span></>}
          {order.courier && order.trackingNumber && " · "}
          {order.trackingNumber && <>Tracking number: <span className="font-medium select-all">{order.trackingNumber}</span></>}
        </p>
      )}

      <ul className="mt-8 divide-y divide-black/10 border-y border-black/10">
        {order.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-4 py-3 text-sm">
            <span>
              <Link href={`/product/${l.slug}`} className="hover:underline">{l.name}</Link>
              <span className="block text-xs text-black/50">
                {l.colour} / {l.size} · Qty {l.quantity}
              </span>
            </span>
            <span className="tabular-nums">{formatPKR(l.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-black/60">Subtotal</dt><dd className="tabular-nums">{formatPKR(order.subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-black/60">Delivery to {order.city}</dt><dd className="tabular-nums">{order.shipping === 0 ? "Free" : formatPKR(order.shipping)}</dd></div>
        <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatPKR(order.total)}</dd></div>
        <div className="flex justify-between text-xs text-black/50"><dt>Payment</dt><dd>{order.payment === "cod" ? "Cash on Delivery" : "Bank / wallet transfer"}</dd></div>
      </dl>

      <p className="mt-8 text-sm text-black/60">
        Questions about this order?{" "}
        <a href={wa} {...externalProps(wa)} className="text-ink underline underline-offset-2 hover:text-brown">
          Contact us
        </a>{" "}
        with your order number.
      </p>
    </section>
  );
}
