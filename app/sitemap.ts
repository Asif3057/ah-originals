import type { MetadataRoute } from "next";
import { collections } from "@/data/collections";
import { pages } from "@/data/pages";
import { activeCategories, getSale, shoppableProducts } from "@/lib/catalog";
import { hasPlaceholders } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo";

// Rebuilt at most once an hour, so new products appear without a redeploy.
export const revalidate = 3600;

// /sitemap.xml: every page worth finding in search. Lists only pages that
// have products, and leaves out content pages that still have [[...]] markers.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, sale] = await Promise.all([shoppableProducts(), activeCategories(), getSale()]);
  const entry = (path: string, priority: number, lastModified?: string) => ({
    url: absoluteUrl(path),
    priority,
    ...(lastModified ? { lastModified } : {}),
  });

  const has = (test: (p: (typeof products)[number]) => boolean) => products.some(test);
  const types = new Map<string, true>();
  for (const p of products) types.set(p.type, true);

  return [
    entry("/", 1),
    entry("/new-in", 0.8),
    ...(sale.length ? [entry("/sale", 0.8)] : []),
    ...categories.filter((c) => has((p) => p.category === c.slug)).map((c) => entry(`/${c.slug}`, 0.9)),
    ...categories.flatMap((c) =>
      c.subcategories
        .filter((s) => has((p) => p.category === c.slug && p.type === s.slug))
        .map((s) => entry(`/${c.slug}/${s.slug}`, 0.7)),
    ),
    ...[...types.keys()].map((t) => entry(`/shop/${t}`, 0.6)),
    ...collections.filter((c) => has((p) => p.collections?.includes(c.slug) ?? false)).map((c) => entry(`/collections/${c.slug}`, 0.6)),
    ...products.map((p) => entry(`/product/${p.slug}`, 0.8, p.createdAt)),
    entry("/track-order", 0.3),
    ...pages.filter((p) => !hasPlaceholders(p)).map((p) => entry(`/pages/${p.slug}`, 0.3)),
  ];
}
