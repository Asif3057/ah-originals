// Site address and helpers for SEO (canonical links, sitemap, share images,
// structured data) and for links in emails.
//
// Set SITE_URL in .env.local / your host's settings to the live address,
// e.g. https://ahoriginals.pk. On Vercel the production address is used
// automatically when SITE_URL isn't set.

import { site } from "@/data/site";

export function siteUrl(): string {
  const raw =
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export const absoluteUrl = (path: string) =>
  /^https?:\/\//.test(path) ? path : `${siteUrl()}${path.startsWith("/") ? "" : "/"}${path}`;

export const SITE_TITLE = `${site.name} | Clothing for Men, Women & Kids in Pakistan`;
export const SITE_DESCRIPTION =
  "Clean, minimal clothing for men, women and kids: tracksuits, hoodies, t-shirts, jeans and more. Cash on Delivery all over Pakistan.";

// Short sales line added to page descriptions, built from the store settings
export const promiseLine = () =>
  `Cash on Delivery all over Pakistan, free delivery over Rs. ${site.freeDeliveryThreshold.toLocaleString("en-PK")}, easy ${site.exchangeDays}-day exchange.`;

// Search engines use the first ~155 characters
export function describe(...parts: (string | undefined)[]): string {
  const text = parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  return text.length <= 160 ? text : `${text.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

// "Men's", "Women's", "Kids'"
export const possessive = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);

// JSON-LD for a <script type="application/ld+json">. "<" is escaped so text
// from the database can never close the script tag.
export const jsonLd = (data: unknown) => ({
  __html: JSON.stringify(data).replace(/</g, "\\u003c"),
});
