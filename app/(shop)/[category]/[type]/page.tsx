import type { Metadata } from "next";
import { describe, possessive, promiseLine } from "@/lib/seo";
import { notFound } from "next/navigation";
import { activeCategories, getActiveCategory, getProductsByType } from "@/lib/catalog";
import ProductListing from "@/components/ProductListing";

type Props = { params: Promise<{ category: string; type: string }> };

// Built ahead for current subcategories; new ones from the admin panel render on first visit.
export async function generateStaticParams() {
  return (await activeCategories()).flatMap((c) =>
    c.subcategories.map((s) => ({ category: c.slug, type: s.slug })),
  );
}

async function lookup(category: string, type: string) {
  const c = await getActiveCategory(category);
  const sub = c?.subcategories.find((s) => s.slug === type);
  return c && sub ? { c, sub } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, type } = await params;
  const found = await lookup(category, type);
  if (!found) return {};
  const title = `${possessive(found.c.name)} ${found.sub.name}`;
  return {
    title,
    description: describe(`Shop ${title.toLowerCase()} at AH Originals.`, found.c.description, promiseLine()),
    alternates: { canonical: `/${found.c.slug}/${found.sub.slug}` },
  };
}

export default async function SubcategoryPage({ params }: Props) {
  const { category, type } = await params;
  const found = await lookup(category, type);
  if (!found) notFound();
  const { c, sub } = found;

  return (
    <ProductListing
      eyebrow={{ name: c.name, href: `/${c.slug}` }}
      title={sub.name}
      products={await getProductsByType(c.slug, sub.slug)}
    />
  );
}
