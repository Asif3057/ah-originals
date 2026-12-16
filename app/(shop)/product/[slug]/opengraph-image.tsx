import { currentPrice, fitLine, getShoppableProduct, isOnSale, primaryImage } from "@/lib/catalog";
import { formatPKR } from "@/lib/format";
import { brandCard, OG_SIZE, photoForOg } from "@/lib/og";

export const alt = "AH Originals product";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getShoppableProduct(slug);
  if (!p) return brandCard({ title: "AH Originals" });
  return brandCard({
    eyebrow: fitLine(p),
    title: p.name,
    photo: await photoForOg(primaryImage(p)?.src),
    price: formatPKR(p.price),
    salePrice: isOnSale(p) ? formatPKR(currentPrice(p)) : undefined,
  });
}
