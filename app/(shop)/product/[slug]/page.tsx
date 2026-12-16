import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  currentPrice,
  getCompleteTheLook,
  getShoppableProduct,
  getYouMayAlsoLike,
  isSoldOut,
  shoppableProducts,
} from "@/lib/catalog";
import { chartFor } from "@/data/sizeCharts";
import { getSizeSystem } from "@/lib/sizes";
import ProductDetails from "@/components/product/ProductDetails";
import { formatPKR } from "@/lib/format";
import { absoluteUrl, describe, jsonLd, possessive, promiseLine } from "@/lib/seo";
import ProductRow from "@/components/ProductRow";

type Props = { params: Promise<{ slug: string }> };

// Built ahead for current products; products added in the admin panel render on first visit.
export async function generateStaticParams() {
  return (await shoppableProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getShoppableProduct(slug);
  if (!p) return {};
  return {
    title: `${p.name} | ${possessive(p.categoryName)} ${p.typeName}`,
    description: describe(p.description, `${formatPKR(currentPrice(p))}.`, promiseLine()),
    alternates: { canonical: `/product/${p.slug}` },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getShoppableProduct(slug);
  if (!product) notFound();

  const completeLook = await getCompleteTheLook(product);
  const alsoLike = await getYouMayAlsoLike(product, completeLook, 4);

  // Structured data so search engines can show price, stock and the breadcrumb trail
  const url = absoluteUrl(`/product/${product.slug}`);
  const photos = product.images.map((i) => i.src).filter((src) => !src.endsWith(".svg"));
  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      sku: product.id,
      url,
      ...(photos.length ? { image: photos.slice(0, 6).map(absoluteUrl) } : {}),
      brand: { "@type": "Brand", name: "AH Originals" },
      color: product.colours.map((c) => c.name).join(", "),
      offers: {
        "@type": "Offer",
        url,
        priceCurrency: "PKR",
        price: currentPrice(product),
        itemCondition: "https://schema.org/NewCondition",
        availability: isSoldOut(product) ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: "Home", path: "/" },
        { name: product.categoryName, path: `/${product.category}` },
        { name: product.typeName, path: `/${product.category}/${product.type}` },
        { name: product.name, path: `/product/${product.slug}` },
      ].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />

      <nav aria-label="Breadcrumb" className="px-5 py-4 text-xs text-black/50 md:px-0 md:py-6">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:text-ink">Home</Link></li>
          <li aria-hidden>/</li>
          <li><Link href={`/${product.category}`} className="hover:text-ink">{product.categoryName}</Link></li>
          <li aria-hidden>/</li>
          <li><Link href={`/${product.category}/${product.type}`} className="hover:text-ink">{product.typeName}</Link></li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-ink">{product.name}</li>
        </ol>
      </nav>

      <ProductDetails
        product={product}
        sizeSystem={getSizeSystem(product.sizeSystem)}
        sizeChart={chartFor(product.sizeSystem, product.gender)}
      />

      {completeLook.length > 0 && (
        <section className="px-5 pt-16 md:px-0 md:pt-24">
          <h2 className="mb-8 text-xl font-semibold md:text-2xl">Complete the Look</h2>
          <ProductRow products={completeLook} />
        </section>
      )}

      {alsoLike.length > 0 && (
        <section className="px-5 pt-16 md:px-0 md:pt-24">
          <h2 className="mb-8 text-xl font-semibold md:text-2xl">You May Also Like</h2>
          <ProductRow products={alsoLike} />
        </section>
      )}
    </div>
  );
}
