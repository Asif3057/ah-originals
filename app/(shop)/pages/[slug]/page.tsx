import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage, pages, type Block } from "@/data/pages";
import { sizeCharts } from "@/data/sizeCharts";
import { OTHER_CITY_ZONE, ZONE_LABELS, ZONE_RATES, cities, type ShippingZone } from "@/data/shipping";
import { site } from "@/data/site";
import { formatPKR } from "@/lib/format";
import { hasPlaceholders } from "@/lib/content";
import RichText from "@/components/RichText";
import SizeChartTable from "@/components/product/SizeChartTable";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return pages.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getPage(slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `/pages/${page.slug}` },
    // Hidden from search engines until every [[...]] has been filled in
    robots: hasPlaceholders(page) ? { index: false, follow: true } : undefined,
  };
}

export default async function InfoPage({ params }: Props) {
  const { slug } = await params;
  const page = getPage(slug);
  if (!page) notFound();

  return (
    <div className="mx-auto max-w-2xl px-5 py-12 md:py-20">
      <h1 className="text-3xl font-semibold md:text-4xl">{page.title}</h1>
      {page.lastUpdated && (
        <p className="mt-3 text-xs text-black/50">
          Last updated: <RichText text={page.lastUpdated} />
        </p>
      )}
      <div className="mt-8 space-y-4 text-sm leading-relaxed text-black/70">
        {page.body.map((block, i) => (
          <BlockView key={i} block={block} />
        ))}
      </div>

      {page.showSizeGuide && (
        <div className="mt-12 space-y-14">
          {sizeCharts.map((chart) => (
            <section key={chart.key}>
              <h2 className="mb-4 text-lg font-semibold">{chart.title}</h2>
              <SizeChartTable chart={chart} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function BlockView({ block }: { block: Block }) {
  if (typeof block === "string") {
    return (
      <p>
        <RichText text={block} />
      </p>
    );
  }
  if ("heading" in block) {
    return <h2 className="pt-6 text-base font-semibold text-ink">{block.heading}</h2>;
  }
  if ("list" in block) {
    return (
      <ul className="list-disc space-y-2 pl-5">
        {block.list.map((item, i) => (
          <li key={i}>
            <RichText text={item} />
          </li>
        ))}
      </ul>
    );
  }
  return <ShippingRates />;
}

// Delivery charge per zone, from data/shipping.ts (the same rates as checkout)
function ShippingRates() {
  const zones = Object.keys(ZONE_RATES) as ShippingZone[];
  const examples = (z: ShippingZone) => {
    const names = cities.filter((c) => c.zone === z).map((c) => c.name);
    return z === "standard" ? `${names.length} other cities, e.g. ${names.slice(0, 4).join(", ")}` : names.join(", ");
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-black/15 text-xs text-black/50">
            <th className="py-2 pr-4 font-medium">Area</th>
            <th className="py-2 pr-4 font-medium">Cities</th>
            <th className="py-2 text-right font-medium">Under {formatPKR(site.freeDeliveryThreshold)}</th>
          </tr>
        </thead>
        <tbody>
          {zones.map((z) => (
            <tr key={z} className="border-b border-black/5 align-top">
              <td className="py-3 pr-4 whitespace-nowrap text-ink">{ZONE_LABELS[z]}</td>
              <td className="py-3 pr-4">{examples(z)}</td>
              <td className="py-3 text-right whitespace-nowrap tabular-nums">{formatPKR(ZONE_RATES[z])}</td>
            </tr>
          ))}
          <tr className="align-top">
            <td className="py-3 pr-4 text-ink">Other areas</td>
            <td className="py-3 pr-4">Not in the list at checkout</td>
            <td className="py-3 text-right tabular-nums">{formatPKR(ZONE_RATES[OTHER_CITY_ZONE])}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
