"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { externalProps, site } from "@/data/site";
import { TRANSFER_OPTIONS } from "@/lib/checkout";
import { formatPKR } from "@/lib/format";
import type { OrderLine } from "@/lib/order-types";

const LAST_ORDER_KEY = "ah-last-order";

interface OrderSummary {
  orderNumber: string;
  emailed?: boolean; // a confirmation email is on its way
  firstName: string;
  payment: "cod" | "transfer";
  via?: string;
  city: string;
  lines: OrderLine[];
  subtotal: number;
  shipping: number;
  total: number;
}

// Details come from this browser tab only (sessionStorage), never from the
// server, so nobody can look up someone else's order by guessing a number.
export default function ThankYouPage() {
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderSummary | null>(null);

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("order");
    setOrderNumber(n);
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY) ?? "null") as OrderSummary | null;
      if (saved && saved.orderNumber === n) setOrder(saved);
    } catch {}
  }, []);

  const waText = `Hi AH Originals, I have a question about my order ${orderNumber ?? ""}.`;
  const waHref = site.whatsapp
    ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(waText)}`
    : "/pages/contact";
  const via = TRANSFER_OPTIONS.find((o) => o.key === order?.via)?.label;

  return (
    <div className="mx-auto max-w-2xl px-5 py-14 md:py-20">
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h1 className="mt-6 text-2xl font-semibold md:text-3xl">
          Thank you{order?.firstName ? `, ${order.firstName}` : ""}!
        </h1>
        <p className="mt-3 text-sm text-black/60">Your order has been placed.</p>

        {orderNumber && (
          <div className="mx-auto mt-8 inline-block border border-black/15 px-8 py-5">
            <p className="font-heading text-[11px] font-semibold tracking-[0.2em] text-black/50 uppercase">Order number</p>
            <p className="mt-1 text-2xl font-semibold tracking-wide select-all">{orderNumber}</p>
          </div>
        )}
        <p className="mt-4 text-xs text-black/50">
          {order?.emailed ? "We've emailed your order confirmation. " : "Please keep this number. "}
          {orderNumber && (
            <>
              You can{" "}
              <Link href={`/track-order?order=${encodeURIComponent(orderNumber)}`} className="text-ink underline underline-offset-2">
                track your order
              </Link>{" "}
              any time.
            </>
          )}
        </p>
      </div>

      <div className="mt-10 bg-sand px-6 py-5 text-sm leading-relaxed">
        <p className="font-semibold">What happens next</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-black/75">
          {order?.payment === "transfer" ? (
            <>
              <li>We check your {via ?? "transfer"} payment screenshot.</li>
              <li>We confirm your order by call or WhatsApp.</li>
            </>
          ) : (
            <li>We call or WhatsApp you to confirm your order.</li>
          )}
          <li>Your order is delivered in {site.deliveryTime}{order?.city ? ` to ${order.city}` : ""}.</li>
          {order?.payment !== "transfer" && <li>Pay {order ? formatPKR(order.total) : "the total"} in cash on delivery.</li>}
        </ol>
      </div>

      {order && (
        <div className="mt-10">
          <h2 className="text-sm font-semibold">Order summary</h2>
          <ul className="mt-4 divide-y divide-black/10 border-y border-black/10">
            {order.lines.map((l) => (
              <li key={`${l.slug}-${l.colour}-${l.size}`} className="flex justify-between gap-4 py-3 text-sm">
                <span>
                  {l.name} <span className="text-black/50">· {l.colour} / {l.size} × {l.quantity}</span>
                </span>
                <span>{formatPKR(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPKR(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{order.shipping === 0 ? "Free" : formatPKR(order.shipping)}</dd></div>
            <div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatPKR(order.total)}</dd></div>
            <div className="flex justify-between pt-1 text-black/60">
              <dt>Payment</dt>
              <dd>{order.payment === "cod" ? "Cash on Delivery" : `${via ?? "Transfer"} (screenshot received)`}</dd>
            </div>
          </dl>
        </div>
      )}

      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        <Link href="/" className="bg-ink py-4 text-center font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase hover:bg-brown">
          Continue shopping
        </Link>
        <a href={waHref} {...externalProps(waHref)} className="border border-ink py-4 text-center font-heading text-xs font-semibold tracking-[0.25em] uppercase hover:bg-ink hover:text-white">
          Questions? WhatsApp us
        </a>
      </div>
    </div>
  );
}
