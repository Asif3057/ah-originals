import { getActiveCategory, getBestSellers, getProductsByCategory, primaryImage } from "@/lib/catalog";
import { brandCard, OG_SIZE, photoForOg } from "@/lib/og";

export const alt = "AH Originals category";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const c = await getActiveCategory(category);
  if (!c) return brandCard({ title: "AH Originals" });
  // Photo: the category's best seller, otherwise its newest product
  const best = (await getBestSellers(50)).find((p) => p.category === c.slug);
  const pick = best ?? (await getProductsByCategory(c.slug))[0];
  return brandCard({
    eyebrow: "Shop",
    title: c.name,
    subtitle: c.description,
    photo: await photoForOg(pick ? primaryImage(pick)?.src : undefined),
  });
}
