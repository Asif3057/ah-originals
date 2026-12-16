"use client";

import Link from "next/link";
import { formatPKR } from "@/lib/format";
import { isOnSale } from "@/lib/product-utils";
import ProductImage from "../ProductImage";
import { useCart } from "../CartContext";
import type { CartLine } from "./useCartLines";

// One cart line with quantity stepper and remove. `compact` for the drawer.
export default function CartLineItem({
  line,
  compact = false,
  onNavigate,
}: {
  line: CartLine;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const { setQuantity, remove } = useCart();
  const { product: p, colour, size, quantity, stock } = line;
  const key = { slug: p.slug, colour, size };
  const href = `/product/${p.slug}?colour=${encodeURIComponent(colour)}`;

  return (
    <li className={`flex gap-4 ${compact ? "py-4" : "py-6"}`}>
      <Link href={href} onClick={onNavigate} className={`shrink-0 ${compact ? "w-20" : "w-24 md:w-28"}`}>
        <ProductImage image={line.image} sizes="112px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex justify-between gap-3">
          <div className="min-w-0">
            <Link href={href} onClick={onNavigate} className="block text-sm hover:text-brown">
              {p.name}
            </Link>
            <p className="mt-1 text-xs text-black/50">
              {colour} / {size}
            </p>
            {!compact && (
              <p className="mt-1 text-xs text-black/50">
                {formatPKR(line.unitPrice)} each
              </p>
            )}
            {line.problem && <p className="mt-1 text-xs font-medium text-brown">{line.problem}</p>}
          </div>
          <p className={`shrink-0 text-sm ${isOnSale(p) ? "text-sale" : ""}`}>{formatPKR(line.lineTotal)}</p>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center border border-black/15">
            <button
              className="flex h-8 w-8 items-center justify-center"
              aria-label={`Decrease quantity of ${p.name}`}
              onClick={() => setQuantity(key, quantity - 1)}
            >
              −
            </button>
            <span className="w-8 text-center text-sm tabular-nums" aria-label="Quantity">{quantity}</span>
            <button
              className="flex h-8 w-8 items-center justify-center disabled:text-black/20"
              aria-label={`Increase quantity of ${p.name}`}
              disabled={quantity >= stock}
              onClick={() => setQuantity(key, quantity + 1)}
            >
              +
            </button>
          </div>
          <button className="text-xs text-black/50 underline hover:text-ink" onClick={() => remove(key)}>
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}
