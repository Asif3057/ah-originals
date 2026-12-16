import type { Metadata } from "next";
import { Suspense } from "react";
import { searchProducts } from "@/lib/catalog";
import ProductBrowser from "@/components/ProductBrowser";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

type Props = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const results = await searchProducts(q);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-16">
      <h1 className="text-3xl font-semibold md:text-4xl">Search</h1>

      <form action="/search" role="search" className="mt-8 flex max-w-xl border-b border-ink">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search products"
          aria-label="Search products"
          className="w-full bg-transparent py-3 text-base outline-none placeholder:text-black/40"
        />
        <button type="submit" className="font-heading text-xs font-semibold tracking-[0.2em] uppercase">
          Search
        </button>
      </form>

      {q && (
        <p className="mt-6 text-sm text-black/60">
          {results.length} {results.length === 1 ? "result" : "results"} for &ldquo;{q}&rdquo;
        </p>
      )}

      {results.length > 0 && (
        <div className="mt-8">
          <Suspense>
            <ProductBrowser key={q} products={results} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
