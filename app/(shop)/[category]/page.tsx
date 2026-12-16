import type { Metadata } from "next";
import { describe, possessive, promiseLine } from "@/lib/seo";
import { notFound } from "next/navigation";
import { activeCategories, getActiveCategory, getProductsByCategory } from "@/lib/catalog";
import ProductListing from "@/components/ProductListing";

type Props = { params: Promise<{ category: string }> };

// Built ahead for current categories; new ones from the admin panel render on first visit.
export async function generateStaticParams() {
  return (await activeCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const c = await getActiveCategory(category);
  if (!c) return {};
  return {
    title: `${possessive(c.name)} Clothing`,
    description: describe(c.description, promiseLine()),
    alternates: { canonical: `/${c.slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const c = await getActiveCategory(category);
  if (!c) notFound();

  return (
    <ProductListing
      title={c.name}
      description={c.description}
      products={await getProductsByCategory(c.slug)}
    />
  );
}
