"use client";

import Link from "next/link";
import { useCartLines } from "@/components/cart/useCartLines";
import CartLineItem from "@/components/cart/CartLineItem";
import FreeDeliveryBar from "@/components/cart/FreeDeliveryBar";
import { formatPKR } from "@/lib/format";
import { site } from "@/data/site";

const btn = "block w-full py-4 text-center font-heading text-xs font-semibold tracking-[0.25em] uppercase transition-colors";

export default function CartPage() {
  const { lines, subtotal, count, hasProblems, loaded } = useCartLines();

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-16">
      <h1 className="text-3xl font-semibold">Your cart{lines.length > 0 && ` (${count})`}</h1>

      {!loaded ? null : lines.length === 0 ? (
        <div className="mt-10">
          <p className="text-sm text-black/60">Your cart is empty.</p>
          <Link href="/new-in" className={`${btn} mt-8 max-w-xs bg-ink text-white hover:bg-brown`}>
            Continue shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
          <div>
            <div className="bg-sand px-5 py-4">
              <FreeDeliveryBar subtotal={subtotal} />
            </div>
            <ul className="mt-2 divide-y divide-black/10 border-b border-black/10">
              {lines.map((l) => (
                <CartLineItem key={`${l.slug}-${l.colour}-${l.size}`} line={l} />
              ))}
            </ul>
            <Link href="/new-in" className="mt-6 inline-block text-sm underline underline-offset-4 hover:text-brown">
              Continue shopping
            </Link>
          </div>

          <aside className="h-fit space-y-4 border border-black/10 p-6 lg:sticky lg:top-28">
            <h2 className="text-sm font-semibold">Order summary</h2>
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Delivery</span>
              <span className="text-black/60">
                {subtotal >= site.freeDeliveryThreshold ? "Free" : "Calculated at checkout"}
              </span>
            </div>
            <div className="flex justify-between border-t border-black/10 pt-4 text-base font-semibold">
              <span>Total</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            {hasProblems && (
              <p className="text-xs text-brown">Some items have changed. Please update them before checking out.</p>
            )}
            {hasProblems ? (
              <span className={`${btn} cursor-not-allowed bg-black/30 text-white`} aria-disabled>
                Checkout
              </span>
            ) : (
              <Link href="/checkout" className={`${btn} bg-ink text-white hover:bg-brown`}>
                Checkout
              </Link>
            )}
            <ul className="space-y-1 pt-2 text-xs text-black/60">
              <li>Cash on Delivery available</li>
              <li>Delivery in {site.deliveryTime}</li>
              <li>Easy {site.exchangeDays}-day exchange</li>
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
