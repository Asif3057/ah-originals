import { brandCard, OG_SIZE } from "@/lib/og";

// Default share image for every page without its own
export const alt = "AH Originals: clothing for men, women and kids";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return brandCard({
    eyebrow: "Designed in Pakistan",
    title: "Clean, minimal clothing",
    subtitle: "For men, women and kids. Tracksuits, hoodies, t-shirts, jeans and more.",
  });
}
