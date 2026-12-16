import type { Metadata } from "next";
import { describe, promiseLine } from "@/lib/seo";
import { notFound } from "next/navigation";
import { activeCategories, getProductsByTypeAllCategories } from "@/lib/catalog";
import ProductListing from "@/components/ProductListing";

// One product type across every live category, e.g. /shop/tracksuits shows
// men's, women's and kids' tracksuits. Types come from category subcategories.

type Props = { params: Promise<{ type: string }> };

async function allTypes() {
  const map = new Map<string, string>();
  for (const c of await activeCategories())
    for (const s of c.subcategories) if (!map.has(s.slug)) map.set(s.slug, s.name);
  return map;
}

export async function generateStaticParams() {
  return [...(await allTypes()).keys()].map((type) => ({ type }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type } = await params;
  const name = (await allTypes()).get(type);
  if (!name) return {};
  return {
    title: name,
    description: describe(`Shop ${name.toLowerCase()} for men, women and kids at AH Originals.`, promiseLine()),
    alternates: { canonical: `/shop/${type}` },
  };
}

export default async function ShopTypePage({ params }: Props) {
  const { type } = await params;
  const name = (await allTypes()).get(type);
  if (!name) notFound();

  const products = await getProductsByTypeAllCategories(type);

  return (
    <ProductListing
      eyebrow={{ name: "Shop all", href: "/new-in" }}
      title={name}
      products={products}
    />
  );
}
