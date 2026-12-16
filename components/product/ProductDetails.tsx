"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import type { SizeSystem } from "@/lib/sizes";
import type { SizeChart } from "@/data/sizeCharts";
import {
  LOW_SIZE_THRESHOLD,
  colourStock,
  discountPercent,
  displayBadges,
  fitLine,
  imagesForColour,
  isSoldOut,
  sizesForColour,
  stockFor,
} from "@/lib/product-utils";
import { externalProps, site } from "@/data/site";
import { formatPKR } from "@/lib/format";
import { useCart } from "../CartContext";
import { rememberProduct } from "../useProducts";
import Price from "../Price";
import WishlistButton from "../WishlistButton";
import { WhatsAppIcon } from "../icons";
import Gallery from "./Gallery";
import SizeGuideModal from "./SizeGuideModal";

const label = "font-heading text-xs font-semibold tracking-[0.2em] uppercase";

export default function ProductDetails({
  product,
  sizeSystem,
  sizeChart,
}: {
  product: Product;
  sizeSystem: SizeSystem;
  sizeChart?: SizeChart;
}) {
  const router = useRouter();
  const { add } = useCart();

  // Start on the first colour that has stock
  const [colour, setColourState] = useState(
    (product.colours.find((c) => colourStock(product, c.name) > 0) ?? product.colours[0])?.name ?? "",
  );
  const single = product.sizes.length === 1;
  const [size, setSize] = useState<string | null>(
    single && stockFor(product, colour, product.sizes[0].size) > 0 ? product.sizes[0].size : null,
  );
  const sizes = sizesForColour(product, colour);

  // Changing colour keeps the size only if it's in stock in the new colour
  function setColour(name: string) {
    setColourState(name);
    setMessage(null);
    if (single) setSize(stockFor(product, name, product.sizes[0].size) > 0 ? product.sizes[0].size : null);
    else if (size && stockFor(product, name, size) === 0) setSize(null);
  }
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [waHref, setWaHref] = useState("/pages/contact");

  // Open in the colour chosen on the product card (?colour=Black)
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("colour");
    if (wanted && product.colours.some((c) => c.name === wanted)) setColour(wanted);
  }, [product.colours]);

  // WhatsApp message with the product, colour, size and link
  useEffect(() => {
    if (!site.whatsapp) return;
    const url = `${window.location.origin}/product/${product.slug}?colour=${encodeURIComponent(colour)}`;
    const text = `Hi AH Originals, I have a question about the ${product.name} (${colour}${size ? `, size ${size}` : ""}).\n${url}`;
    setWaHref(`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`);
  }, [product.slug, product.name, colour, size]);

  const soldOut = isSoldOut(product);
  const colourSoldOut = !soldOut && colourStock(product, colour) === 0;
  const pct = discountPercent(product);
  const badges = displayBadges(product);
  const sizeStock = size ? stockFor(product, colour, size) : 0;

  function addToCart(openDrawer = true): boolean {
    if (!size) {
      setMessage({ text: `Please choose a ${sizeSystem.label.toLowerCase()}`, error: true });
      return false;
    }
    rememberProduct(product);
    const ok = add({ slug: product.slug, colour, size }, sizeStock, { openDrawer });
    setMessage(
      ok
        ? { text: `Added to cart: ${colour} / ${size}` }
        : { text: `You already have all ${sizeStock} available in this colour and size in your cart`, error: true },
    );
    return ok;
  }

  function buyNow() {
    if (!size) return addToCart();
    addToCart(false); // even if the stock limit is reached, the item is already in the cart
    router.push("/checkout");
  }

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-10 lg:gap-16">
      <Gallery key={colour} images={imagesForColour(product, colour)} />

      <div className="px-5 pb-6 md:sticky md:top-28 md:self-start md:px-0">
        <p className="text-[11px] tracking-wide text-black/50 uppercase">{fitLine(product)}</p>

        <div className="mt-2 flex items-start justify-between gap-4">
          <h1 className="text-2xl leading-tight font-semibold md:text-3xl">{product.name}</h1>
          <WishlistButton slug={product.slug} name={product.name} className="-mt-1 -mr-2 p-2 hover:text-brown" />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Price price={product.price} salePrice={product.salePrice} className="text-lg" />
          {pct > 0 && (
            <span className="bg-sale px-2 py-1 font-heading text-[10px] font-semibold tracking-[0.15em] text-white uppercase">
              Sale -{pct}%
            </span>
          )}
          {badges.includes("New") && (
            <span className="bg-sand px-2 py-1 font-heading text-[10px] font-semibold tracking-[0.15em] uppercase">New</span>
          )}
          {badges.includes("Low Stock") && (
            <span className="bg-sand px-2 py-1 font-heading text-[10px] font-semibold tracking-[0.15em] text-brown uppercase">
              Low stock
            </span>
          )}
        </div>

        <p className="mt-6 text-sm leading-relaxed text-black/70">{product.description}</p>

        {/* Colour */}
        <div className="mt-8">
          <p className={label}>
            Colour: <span className="font-sans font-normal tracking-normal normal-case">{colour}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {product.colours.map((c) => (
              <button
                key={c.name}
                onClick={() => setColour(c.name)}
                aria-label={c.name}
                aria-pressed={colour === c.name}
                title={c.name}
                className={`h-10 w-10 rounded-full border p-1 ${colour === c.name ? "border-ink" : "border-transparent hover:border-black/30"}`}
              >
                <span className="block h-full w-full rounded-full border border-black/15" style={{ backgroundColor: c.hex }} />
              </button>
            ))}
          </div>
        </div>

        {/* Size */}
        {!single && (
          <div className="mt-8">
            <div className="flex items-baseline justify-between">
              <p className={label}>
                {sizeSystem.label}
                {size && <span className="font-sans font-normal tracking-normal normal-case">: {size}</span>}
              </p>
              {sizeChart && (
                <button onClick={() => setGuideOpen(true)} className="text-xs underline underline-offset-2 hover:text-brown">
                  Size guide
                </button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
              {sizes.map(({ size: s, stock }) => {
                const out = stock === 0;
                return (
                  <button
                    key={s}
                    disabled={out}
                    onClick={() => {
                      setSize(s);
                      setMessage(null);
                    }}
                    aria-pressed={size === s}
                    aria-label={out ? `${s}, sold out` : s}
                    title={out ? "Sold out" : undefined}
                    className={`relative overflow-hidden border py-3 text-sm transition-colors ${
                      out
                        ? "cursor-not-allowed border-black/5 bg-black/[0.03] text-black/30"
                        : size === s
                          ? "border-ink bg-ink text-white"
                          : "border-black/15 hover:border-ink"
                    }`}
                  >
                    {s}
                    {out && (
                      <span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top_right,transparent_calc(50%-0.5px),rgba(0,0,0,0.15)_50%,transparent_calc(50%+0.5px))]" />
                    )}
                  </button>
                );
              })}
            </div>
            {size && sizeStock > 0 && sizeStock <= LOW_SIZE_THRESHOLD && (
              <p className="mt-3 text-xs text-brown">Hurry, only {sizeStock} left in {size}</p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="mt-8 grid gap-2 sm:grid-cols-2">
          <button
            onClick={() => addToCart()}
            disabled={soldOut || colourSoldOut}
            className="bg-ink py-4 font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase transition-colors hover:bg-brown disabled:cursor-not-allowed disabled:bg-black/30"
          >
            {soldOut ? "Sold out" : colourSoldOut ? "Sold out in this colour" : "Add to Cart"}
          </button>
          {!soldOut && !colourSoldOut && (
            <button
              onClick={buyNow}
              className="border border-ink py-4 font-heading text-xs font-semibold tracking-[0.25em] uppercase transition-colors hover:bg-ink hover:text-white"
            >
              Buy Now
            </button>
          )}
        </div>
        <p
          className={`mt-3 min-h-5 text-center text-xs ${message?.error ? "text-brown" : "text-black/70"}`}
          aria-live="polite"
        >
          {message?.text}
          {message && !message.error && (
            <>
              {" · "}
              <Link href="/cart" className="underline">View cart</Link>
            </>
          )}
        </p>

        {/* Delivery note */}
        <p className="mt-2 flex items-start gap-3 bg-sand px-4 py-3 text-sm">
          <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-brown" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
            <path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7" />
            <circle cx="6.5" cy="17" r="1.7" />
            <circle cx="17" cy="17" r="1.7" />
          </svg>
          <span>Delivery in {site.deliveryTime}, Cash on Delivery available</span>
        </p>

        {/* WhatsApp */}
        <a
          href={waHref}
          {...externalProps(waHref)}
          className="mt-3 flex items-center justify-center gap-2 border border-black/15 py-3 text-sm transition-colors hover:border-ink"
        >
          <WhatsAppIcon className="h-5 w-5" />
          Ask about this product
        </a>

        {/* Info dropdowns */}
        <div className="mt-8 border-t border-black/10">
          <Section title="Details & Fabric" open>
            <ul className="list-disc space-y-1 pl-5">
              <li>{product.fit} fit</li>
              {product.details.map((d) => <li key={d}>{d}</li>)}
            </ul>
            <p className="mt-3"><span className="text-ink">Fabric:</span> {product.fabric}</p>
          </Section>
          <Section title="Care">
            <ul className="list-disc space-y-1 pl-5">
              {product.care.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </Section>
          <Section title="Delivery & Exchange">
            <ul className="space-y-2">
              <li>Delivery in {site.deliveryTime} all over Pakistan.</li>
              <li>Free delivery on orders above {formatPKR(site.freeDeliveryThreshold)}.</li>
              <li>Cash on Delivery available on every order.</li>
              <li>
                Easy {site.exchangeDays}-day exchange.{" "}
                <Link href="/pages/exchanges-returns" className="underline">See exchange policy</Link>
              </li>
            </ul>
          </Section>
        </div>
      </div>

      {sizeChart && (
        <SizeGuideModal chart={sizeChart} open={guideOpen} onClose={() => setGuideOpen(false)} highlight={size} />
      )}
    </div>
  );
}

function Section({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-black/10">
      <summary className={`${label} flex cursor-pointer list-none items-center justify-between py-5 [&::-webkit-details-marker]:hidden`}>
        {title}
        <span aria-hidden className="text-lg leading-none font-light transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="pb-6 text-sm leading-relaxed text-black/70">{children}</div>
    </details>
  );
}
