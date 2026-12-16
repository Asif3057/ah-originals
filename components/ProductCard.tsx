"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import {
  discountPercent,
  displayBadges,
  fitLine,
  imagesForColour,
  isSoldOut,
  sizesForColour,
  stockFor,
} from "@/lib/product-utils";
import { getSizeSystem } from "@/lib/sizes";
import { useCart } from "./CartContext";
import { rememberProduct } from "./useProducts";
import Price from "./Price";
import WishlistButton from "./WishlistButton";
import { CloseIcon } from "./icons";

const MAX_DOTS = 5;
const tag = "px-2 py-1 font-heading text-[10px] font-semibold tracking-[0.15em] uppercase";

// Reusable product card: hover shows the second photo, colour dots switch the
// photo, quick add opens a size picker. Use it in every product grid or row.
export default function ProductCard({
  product,
  initialColour,
  priority = false,
}: {
  product: Product;
  initialColour?: string; // e.g. the colour a shopper filtered by
  priority?: boolean;
}) {
  const first = product.colours[0]?.name ?? "";
  const [colour, setColour] = useState(
    initialColour && product.colours.some((c) => c.name === initialColour) ? initialColour : first,
  );

  const [front, back] = imagesForColour(product, colour);
  const soldOut = isSoldOut(product);
  const badges = displayBadges(product);
  const pct = discountPercent(product);
  const href = `/product/${product.slug}${colour !== first ? `?colour=${encodeURIComponent(colour)}` : ""}`;
  const sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

  return (
    <div className="group relative">
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden className="block">
          <div className="relative aspect-[3/4] overflow-hidden bg-sand">
            {front && (
              <Image
                src={front.src}
                alt={front.alt}
                fill
                sizes={sizes}
                priority={priority}
                unoptimized={front.src.endsWith(".svg")}
                className="object-cover"
              />
            )}
            {back && (
              <Image
                src={back.src}
                alt=""
                fill
                sizes={sizes}
                unoptimized={back.src.endsWith(".svg")}
                className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            )}
            {soldOut && <div className="absolute inset-0 bg-white/40" />}
          </div>
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          {soldOut ? (
            <span className={`${tag} bg-ink text-white`}>Sold out</span>
          ) : (
            <>
              {pct > 0 && <span className={`${tag} bg-sale text-white`}>-{pct}%</span>}
              {badges.includes("New") && <span className={`${tag} bg-white`}>New</span>}
              {badges.includes("Low Stock") && (
                <span className={`${tag} bg-white text-brown`}>Low stock</span>
              )}
            </>
          )}
        </div>

        <WishlistButton
          slug={product.slug}
          name={product.name}
          className="absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 backdrop-blur hover:bg-white"
        />

        {!soldOut && <QuickAdd product={product} colour={colour} />}
      </div>

      <div className="mt-3 space-y-1">
        <p className="text-[11px] tracking-wide text-black/50 uppercase">{fitLine(product)}</p>
        <Link href={href} className="block text-sm leading-snug hover:text-brown">
          {product.name}
        </Link>
        <Price price={product.price} salePrice={product.salePrice} className="text-sm" />

        {product.colours.length > 1 && (
          <ul className="flex items-center gap-0.5 pt-1" aria-label="Colours">
            {product.colours.slice(0, MAX_DOTS).map((c) => (
              <li key={c.name}>
                <button
                  type="button"
                  onClick={() => setColour(c.name)}
                  aria-label={`Show in ${c.name}`}
                  aria-pressed={colour === c.name}
                  title={c.name}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                    colour === c.name ? "border-ink" : "border-transparent"
                  }`}
                >
                  <span
                    className="block h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hex }}
                  />
                </button>
              </li>
            ))}
            {product.colours.length > MAX_DOTS && (
              <li className="pl-1 text-[11px] text-black/50">+{product.colours.length - MAX_DOTS}</li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}

function QuickAdd({ product, colour }: { product: Product; colour: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { add } = useCart();
  const ref = useRef<HTMLDivElement>(null);
  const system = getSizeSystem(product.sizeSystem);
  const single = product.sizes.length === 1;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function addSize(size: string) {
    rememberProduct(product);
    const ok = add({ slug: product.slug, colour, size }, stockFor(product, colour, size));
    setOpen(true);
    setMessage(ok ? `Added to cart: ${colour} / ${size}` : `No more stock in ${colour} / ${size}`);
    setTimeout(() => {
      setMessage(null);
      setOpen(false);
    }, 1600);
  }

  const openPicker = () => (single ? addSize(product.sizes[0].size) : setOpen(true));

  return (
    <div ref={ref} className="pointer-events-none absolute inset-x-2 bottom-2">
      {open ? (
        <div className="pointer-events-auto bg-white p-3 shadow-[0_8px_30px_rgba(0,0,0,0.12)]" role="dialog" aria-label={`Quick add ${product.name}`}>
          {message ? (
            <p className="py-2 text-center text-xs" aria-live="polite">{message}</p>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="font-heading text-[10px] font-semibold tracking-[0.2em] uppercase">
                  Select {system.label.toLowerCase()}
                </p>
                <button onClick={() => setOpen(false)} aria-label="Close" className="-mr-1 p-1">
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {sizesForColour(product, colour).map(({ size, stock }) => (
                  <button
                    key={size}
                    disabled={stock === 0}
                    onClick={() => addSize(size)}
                    aria-label={stock === 0 ? `${size}, sold out` : `Add size ${size}`}
                    className="border border-black/15 py-2 text-[11px] transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:border-black/5 disabled:text-black/25 disabled:line-through disabled:hover:bg-transparent"
                  >
                    {size}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Mouse: full-width bar on hover. Touch: small round button. */}
          <button
            onClick={openPicker}
            className="pointer-events-auto hidden w-full bg-white/95 py-3 font-heading text-[11px] font-semibold tracking-[0.2em] uppercase opacity-0 transition-opacity group-hover:opacity-100 hover:bg-ink hover:text-white focus-visible:opacity-100 pointer-fine:block"
          >
            Quick add
          </button>
          <button
            onClick={openPicker}
            aria-label={`Quick add ${product.name}`}
            className="pointer-events-auto ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm pointer-fine:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
