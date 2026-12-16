// Fills content-page text from the store settings (see data/pages.ts).

import type { InfoPage } from "@/data/pages";
import { site } from "@/data/site";
import { formatPKR } from "./format";
import { siteUrl } from "./seo";

const missing = (what: string, where = "data/site.ts") => `[[${what}: add it in ${where}]]`;

// "923001234567" → "+92 300 1234567"
const prettyWhatsApp = (n: string) => `+${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}`;

const TOKENS: Record<string, () => string> = {
  freeDelivery: () => formatPKR(site.freeDeliveryThreshold),
  exchangeDays: () => String(site.exchangeDays),
  deliveryTime: () => site.deliveryTime,
  email: () => (site.email ? `[${site.email}](mailto:${site.email})` : missing("your email address")),
  whatsapp: () =>
    site.whatsapp ? `[${prettyWhatsApp(site.whatsapp)}](https://wa.me/${site.whatsapp})` : missing("your WhatsApp number"),
  hours: () => site.business.hours || missing("your opening hours"),
  address: () => site.business.address || missing("your business address"),
  legalName: () => site.business.legalName || missing("your registered business name"),
  siteUrl: () => {
    const url = siteUrl();
    return url.includes("localhost") ? missing("your website address", "SITE_URL in .env.local") : url.replace(/^https?:\/\//, "");
  },
};

export const fillTokens = (text: string) =>
  text.replace(/\{(\w+)\}/g, (m, key: string) => (TOKENS[key] ? TOKENS[key]() : m));

const PLACEHOLDER = /\[\[[^\]]*\]\]/;

// True while the page still has anything marked for the owner to fill in.
export function hasPlaceholders(page: InfoPage): boolean {
  const texts: string[] = [page.lastUpdated ?? ""];
  for (const b of page.body) {
    if (typeof b === "string") texts.push(b);
    else if ("heading" in b) texts.push(b.heading);
    else if ("list" in b) texts.push(...b.list);
  }
  return texts.some((t) => PLACEHOLDER.test(fillTokens(t)));
}
