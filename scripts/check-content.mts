// Lists everything still to fill in before launch:
//   npm run check:content
// - [[...]] markers in the content pages (data/pages.ts)
// - empty contact and business details in data/site.ts that pages use
// - SITE_URL, if it isn't set to the live address

import { pages, type Block } from "../data/pages.ts";
import { paymentAccounts, site } from "../data/site.ts";

const TOKEN_SETTINGS: Record<string, [string, string]> = {
  email: ["email", site.email],
  whatsapp: ["whatsapp", site.whatsapp],
  hours: ["business.hours", site.business.hours],
  address: ["business.address", site.business.address],
  legalName: ["business.legalName", site.business.legalName],
};

const texts = (b: Block): string[] =>
  typeof b === "string" ? [b] : "heading" in b ? [b.heading] : "list" in b ? b.list : [];

let todo = 0;
for (const page of pages) {
  const lines = [page.lastUpdated ?? "", ...page.body.flatMap(texts)];
  const markers = lines.flatMap((t) => [...t.matchAll(/\[\[([^\]]*)\]\]/g)].map((m) => m[1]));
  const missing = new Set<string>();
  for (const t of lines)
    for (const [, key] of t.matchAll(/\{(\w+)\}/g)) {
      const s = TOKEN_SETTINGS[key];
      if (s && !s[1]) missing.add(`data/site.ts → ${s[0]}`);
      if (key === "siteUrl" && !process.env.SITE_URL?.startsWith("https://")) missing.add("SITE_URL (your live https:// address)");
    }
  if (markers.length || missing.size) {
    console.log(`\n/pages/${page.slug}  (${page.title})`);
    for (const m of markers) console.log(`  [ ] ${m}`);
    for (const m of missing) console.log(`  [ ] fill in ${m}`);
    todo += markers.length + missing.size;
  }
}

const empty = (o: Record<string, string>) => Object.values(o).every((v) => !v);
const other: string[] = [];
if (!site.whatsapp) other.push("data/site.ts → whatsapp (WhatsApp button and links)");
if (!site.email) other.push("data/site.ts → email");
if (Object.values(site.social).every((v) => !v)) other.push("data/site.ts → social links");
if (empty(paymentAccounts.bank) && empty(paymentAccounts.jazzcash) && empty(paymentAccounts.easypaisa))
  other.push("data/site.ts → paymentAccounts (shown at checkout for transfers)");
if (other.length) {
  console.log("\nStore settings");
  for (const o of other) console.log(`  [ ] ${o}`);
  todo += other.length;
}

console.log(todo ? `\n${todo} things to fill in. Pages with [[...]] stay hidden from search engines until done.` : "\nAll content filled in.");
