import { NextResponse } from "next/server";
import { getProductsBySlugs } from "@/lib/catalog";

// GET /api/products?slugs=a,b,c  →  { products: Product[] }
// Live product data (prices, stock, photos) for the cart and wishlist.
// Only shoppable products are returned; missing slugs are simply left out.
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("slugs") ?? "";
  const slugs = [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 100);
  const products = slugs.length ? await getProductsBySlugs(slugs) : [];
  return NextResponse.json({ products }, { headers: { "Cache-Control": "no-store" } });
}
