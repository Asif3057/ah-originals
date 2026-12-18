import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { home } from "@/data/home";
import { site } from "@/data/site";
import { absoluteUrl, jsonLd } from "@/lib/seo";
import {
  getBestSellers,
  getCategory,
  getProductsBySlugs,
  getNewIn,
  maxDiscountPercent,
  primaryImage,
} from "@/lib/catalog";
import type { HomeImage } from "@/data/home";
import type { Product } from "@/lib/types";
import HeroSlider from "@/components/home/HeroSlider";
import NewArrivals from "@/components/home/NewArrivals";
import ProductRow from "@/components/ProductRow";
import SectionHeading from "@/components/home/SectionHeading";
import TrustStrip from "@/components/home/TrustStrip";
import ProductImage from "@/components/ProductImage";
import Price from "@/components/Price";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const section = "mx-auto max-w-7xl px-5 pt-20 md:px-8 md:pt-28";

export default async function Home() {
  const newIn = await getNewIn();
  const tabCategories = await Promise.all(home.newArrivalTabs.map(getCategory));
  const arrivalTabs = tabCategories.flatMap((c) => {
    if (!c?.active) return [];
    return [{ slug: c.slug, name: c.name, products: newIn.filter((p) => p.category === c.slug).slice(0, 4) }];
  });

  const bestSellers = await getBestSellers(4);
  const discount = await maxDiscountPercent();
  const lookPool = await getProductsBySlugs(home.shopTheLook.products);
  const lookProducts = home.shopTheLook.products
    .map((slug) => lookPool.find((p) => p.slug === slug))
    .filter((p): p is Product => p !== undefined);

  // Structured data: the store and its search box
  const sameAs = Object.values(site.social).filter(Boolean);
  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "OnlineStore",
      name: site.name,
      url: absoluteUrl("/"),
      logo: absoluteUrl("/icon.png"),
      ...(sameAs.length ? { sameAs } : {}),
      ...(site.email || site.whatsapp
        ? {
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer service",
              areaServed: "PK",
              ...(site.email ? { email: site.email } : {}),
              ...(site.whatsapp ? { telephone: `+${site.whatsapp}` } : {}),
            },
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.name,
      url: absoluteUrl("/"),
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/search")}?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      {/* 1. Hero slider */}
      <HeroSlider slides={home.hero} />

      {/* 2. Shop by category */}
      <section className={section}>
        <SectionHeading title="Shop by Category" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-6 lg:grid-cols-6">
          {home.categoryTiles.map((t) => (
            <li key={t.label}>
              <Link href={t.href} className="group block">
                <Cover
                  image={t.image}
                  className="aspect-[3/4]"
                  sizes="(min-width: 1024px) 16vw, (min-width: 640px) 33vw, 50vw"
                />
                <p
                  className={`mt-3 font-heading text-xs font-semibold tracking-[0.2em] uppercase ${
                    t.sale ? "text-sale" : "group-hover:text-brown"
                  }`}
                >
                  {t.label}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. New arrivals with category toggle */}
      {arrivalTabs.length > 0 && (
        <section className={section}>
          <NewArrivals tabs={arrivalTabs} />
        </section>
      )}

      {/* 4. Split banner */}
      <section className={section}>
        <div className="grid gap-3 md:grid-cols-2 md:gap-6">
          {home.splitBanner.map((b) => (
            <Link key={b.title} href={b.cta.href} className="group block">
              <Cover image={b.image} className="aspect-[4/5]" sizes="(min-width: 768px) 50vw, 100vw" />
              <div className="pt-5 pb-6 md:pt-6">
                <h2 className="text-2xl font-semibold md:text-3xl">{b.title}</h2>
                <p className="mt-2 max-w-sm text-sm text-black/70">{b.text}</p>
                <span className="mt-4 inline-block font-heading text-xs font-semibold tracking-[0.2em] uppercase underline underline-offset-4 group-hover:text-brown">
                  {b.cta.label}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Best sellers */}
      {bestSellers.length > 0 && (
        <section className={section}>
          <SectionHeading title="Best Sellers" />
          <ProductRow products={bestSellers} />
        </section>
      )}

      {/* 6. Sale banner (percentage calculated from real sale prices) */}
      {discount > 0 && (
        <section className="mt-20 bg-sale text-white md:mt-28">
          <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 py-14 md:flex-row md:items-center md:justify-between md:px-8 md:py-20">
            <div>
              <p className="font-heading text-xs font-medium tracking-[0.3em] uppercase opacity-80">
                Sale
              </p>
              <h2 className="mt-3 text-4xl font-semibold md:text-6xl">Up to {discount}% Off</h2>
              <p className="mt-4 max-w-md text-sm opacity-90">{home.saleBanner.text}</p>
            </div>
            <Link
              href={home.saleBanner.cta.href}
              className="shrink-0 bg-white px-10 py-4 font-heading text-xs font-semibold tracking-[0.25em] text-ink uppercase transition-colors hover:bg-sand"
            >
              {home.saleBanner.cta.label}
            </Link>
          </div>
        </section>
      )}

      {/* 7. Shop the look */}
      {lookProducts.length > 0 && (
        <section className={section}>
          <div className="grid gap-8 md:grid-cols-2 md:items-center md:gap-16">
            <Cover
              image={home.shopTheLook.image}
              className="aspect-[4/5]"
              sizes="(min-width: 768px) 50vw, 100vw"
            />
            <div>
              <h2 className="text-xl font-semibold md:text-2xl">{home.shopTheLook.title}</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-black/70">
                {home.shopTheLook.text}
              </p>
              <ul className="mt-8 divide-y divide-black/10 border-y border-black/10">
                {lookProducts.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/product/${p.slug}`} className="group flex items-center gap-4 py-4">
                      <div className="w-20 shrink-0">
                        <ProductImage image={primaryImage(p)} sizes="80px" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm group-hover:text-brown">{p.name}</p>
                        <p className="mt-0.5 text-xs text-black/50">{p.fit} fit</p>
                        <Price price={p.price} salePrice={p.salePrice} className="mt-1 text-sm" />
                      </div>
                      <span className="font-heading text-[11px] font-semibold tracking-[0.2em] uppercase underline underline-offset-4">
                        View
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* 8. Trust strip */}
      <div className="mt-20 md:mt-28">
        <TrustStrip />
      </div>
    </>
  );
}

function Cover({
  image,
  className,
  sizes,
}: {
  image: HomeImage;
  className: string;
  sizes: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-sand ${className}`}>
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes={sizes}
        unoptimized={image.src.endsWith(".svg")}
        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
      />
    </div>
  );
}
