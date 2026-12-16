"use client";

import Link from "next/link";
import { useState } from "react";
import type { Product } from "@/lib/types";
import ProductRow from "../ProductRow";

export interface ArrivalTab {
  slug: string;
  name: string;
  products: Product[];
}

export default function NewArrivals({ tabs }: { tabs: ArrivalTab[] }) {
  const [active, setActive] = useState(tabs[0]?.slug);
  const current = tabs.find((t) => t.slug === active) ?? tabs[0];
  if (!current) return null;

  return (
    <div>
      <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <h2 className="text-xl font-semibold md:text-2xl">New Arrivals</h2>
        <div className="flex items-center justify-between gap-6">
          <div role="tablist" aria-label="New arrivals by category" className="flex gap-1 bg-sand p-1">
            {tabs.map((t) => (
              <button
                key={t.slug}
                role="tab"
                id={`tab-${t.slug}`}
                aria-selected={t.slug === current.slug}
                aria-controls="new-arrivals-panel"
                onClick={() => setActive(t.slug)}
                className={`px-5 py-2 font-heading text-[11px] font-semibold tracking-[0.2em] uppercase transition-colors ${
                  t.slug === current.slug ? "bg-ink text-white" : "hover:text-brown"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
          <Link
            href={`/new-in`}
            className="font-heading text-xs font-medium tracking-[0.2em] whitespace-nowrap uppercase underline underline-offset-4 hover:text-brown"
          >
            View all
          </Link>
        </div>
      </div>

      <div id="new-arrivals-panel" role="tabpanel" aria-labelledby={`tab-${current.slug}`}>
        {current.products.length > 0 ? (
          <ProductRow products={current.products} />
        ) : (
          <p className="text-sm text-black/60">New {current.name.toLowerCase()} styles are coming soon.</p>
        )}
      </div>
    </div>
  );
}
