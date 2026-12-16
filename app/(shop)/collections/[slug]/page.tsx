import type { Metadata } from "next";
import { describe, promiseLine } from "@/lib/seo";
import { notFound } from "next/navigation";
import { collections, getCollection } from "@/data/collections";
import { getProductsByCollection } from "@/lib/catalog";
import ProductListing from "@/components/ProductListing";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return collections.map((c) => ({ slug: c.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = getCollection(slug);
  if (!c) return {};
  return {
    title: c.name,
    description: describe(c.description, promiseLine()),
    alternates: { canonical: `/collections/${c.slug}` },
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const c = getCollection(slug);
  if (!c) notFound();

  return (
    <ProductListing
      eyebrow={{ name: "Collection", href: "/new-in" }}
      title={c.name}
      description={c.description}
      products={await getProductsByCollection(c.slug)}
    />
  );
}
