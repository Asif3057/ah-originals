"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { formatPKR } from "@/lib/format";
import { CloseIcon } from "../icons";
import CartLineItem from "./CartLineItem";
import FreeDeliveryBar from "./FreeDeliveryBar";
import { useCartLines } from "./useCartLines";

const btn = "block w-full py-4 text-center font-heading text-xs font-semibold tracking-[0.25em] uppercase transition-colors";

// Slide-in cart. Opens when an item is added or the cart icon is pressed.
export default function CartDrawer() {
  const { drawerOpen: open, closeDrawer, lines, subtotal, count, hasProblems } = useCartLines();
  const router = useRouter();
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Close on navigation
  useEffect(() => {
    closeDrawer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, closeDrawer]);

  return (
    <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none invisible"}`} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={closeDrawer}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Cart"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/10 px-5">
          <p className="font-heading text-xs font-semibold tracking-[0.2em] uppercase">Your cart ({count})</p>
          <button ref={closeRef} onClick={closeDrawer} aria-label="Close cart" className="-mr-2 p-2">
            <CloseIcon />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <p className="text-sm text-black/60">Your cart is empty.</p>
            <Link href="/new-in" onClick={closeDrawer} className={`${btn} mt-8 bg-ink text-white hover:bg-brown`}>
              Shop new in
            </Link>
          </div>
        ) : (
          <>
            <div className="shrink-0 border-b border-black/10 px-5 py-4">
              <FreeDeliveryBar subtotal={subtotal} />
            </div>
            <ul className="flex-1 divide-y divide-black/10 overflow-y-auto px-5">
              {lines.map((l) => (
                <CartLineItem key={`${l.slug}-${l.colour}-${l.size}`} line={l} compact onNavigate={closeDrawer} />
              ))}
            </ul>
            <div className="shrink-0 space-y-3 border-t border-black/10 px-5 py-5">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span className="font-semibold">{formatPKR(subtotal)}</span>
              </div>
              <p className="text-xs text-black/50">Delivery is calculated at checkout.</p>
              <button
                onClick={() => router.push("/checkout")}
                disabled={hasProblems}
                className={`${btn} bg-ink text-white hover:bg-brown disabled:cursor-not-allowed disabled:bg-black/30`}
              >
                Checkout
              </button>
              <Link href="/cart" onClick={closeDrawer} className={`${btn} border border-ink hover:bg-ink hover:text-white`}>
                View cart
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
