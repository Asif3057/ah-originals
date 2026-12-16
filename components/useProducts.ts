"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";

// Live product data for the cart and wishlist, fetched from /api/products.
// Shared across the page: each product is fetched once, then refreshed when
// it's more than a minute old. `null` means the product is no longer for sale.

const MAX_AGE = 60_000;
const store = new Map<string, { product: Product | null; at: number }>();
const listeners = new Set<() => void>();
const inFlight = new Set<string>();

const notify = () => listeners.forEach((l) => l());

// Pages that already have the product (cards, product page) hand it over,
// so a just-added item shows in the cart straight away.
export function rememberProduct(product: Product) {
  store.set(product.slug, { product, at: Date.now() });
  notify();
}

async function load(slugs: string[]) {
  const todo = slugs.filter((s) => !inFlight.has(s));
  if (todo.length === 0) return;
  todo.forEach((s) => inFlight.add(s));
  try {
    const res = await fetch(`/api/products?slugs=${encodeURIComponent(todo.join(","))}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { products } = (await res.json()) as { products: Product[] };
    const now = Date.now();
    for (const s of todo) store.set(s, { product: products.find((p) => p.slug === s) ?? null, at: now });
  } catch {
    // Network problem: keep what we had; anything never loaded counts as unavailable
    for (const s of todo) if (!store.has(s)) store.set(s, { product: null, at: 0 });
  } finally {
    todo.forEach((s) => inFlight.delete(s));
    notify();
  }
}

export function useProducts(slugs: string[]) {
  const [, rerender] = useState(0);
  const key = [...new Set(slugs)].sort().join(",");

  useEffect(() => {
    const l = () => rerender((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  useEffect(() => {
    const wanted = key ? key.split(",") : [];
    const stale = wanted.filter((s) => {
      const e = store.get(s);
      return !e || Date.now() - e.at > MAX_AGE;
    });
    if (stale.length) load(stale);
  }, [key]);

  const ready = slugs.every((s) => store.has(s));
  const get = (slug: string) => store.get(slug)?.product ?? undefined;
  return { ready, get };
}
