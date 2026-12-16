"use client";

import Link from "next/link";
import { useWishlist } from "@/components/WishlistContext";
import { useProducts } from "@/components/useProducts";
import ProductGrid from "@/components/ProductGrid";

export default function WishlistPage() {
  const { slugs } = useWishlist();
  const products = useProducts(slugs);
  const items = slugs.map(products.get).filter((p) => p !== undefined);

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-20">
      <h1 className="text-3xl font-semibold md:text-4xl">Wishlist</h1>

      {!products.ready ? null : items.length === 0 ? (
        <div className="mt-10">
          <p className="text-sm text-black/60">
            Tap the heart on any product to save it here.
          </p>
          <Link
            href="/new-in"
            className="mt-8 inline-block bg-ink px-8 py-4 font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase hover:bg-brown"
          >
            Shop new in
          </Link>
        </div>
      ) : (
        <div className="mt-10">
          <ProductGrid products={items} />
        </div>
      )}
    </div>
  );
}
