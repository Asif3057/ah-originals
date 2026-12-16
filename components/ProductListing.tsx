import { Suspense } from "react";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { sortProducts, DEFAULT_SORT } from "@/lib/filters";
import ProductBrowser from "./ProductBrowser";
import ProductGrid from "./ProductGrid";

// Page body for any product list: heading + filterable, sortable grid.
export default function ProductListing({
  title,
  description,
  products,
  eyebrow,
  sale,
}: {
  title: string;
  description?: string;
  products: Product[];
  eyebrow?: { name: string; href: string };
  sale?: boolean;
}) {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-16">
      {eyebrow && (
        <Link
          href={eyebrow.href}
          className="font-heading text-xs font-medium tracking-[0.2em] text-black/50 uppercase hover:text-ink"
        >
          {eyebrow.name}
        </Link>
      )}
      <h1 className={`text-3xl font-semibold md:text-4xl ${eyebrow ? "mt-3" : ""} ${sale ? "text-sale" : ""}`}>
        {title}
      </h1>
      {description && <p className="mt-3 max-w-lg text-sm text-black/60">{description}</p>}

      <div className="mt-8">
        {products.length === 0 ? (
          <p className="py-10 text-sm text-black/60">Nothing here yet. Check back soon.</p>
        ) : (
          // Before JavaScript loads (and for search engines) show the plain grid.
          <Suspense
            fallback={
              <div className="mt-6 lg:mt-8">
                <ProductGrid products={sortProducts(products, DEFAULT_SORT)} />
              </div>
            }
          >
            <ProductBrowser products={products} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
