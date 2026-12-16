// Checks data/products.ts for mistakes. Run with:  npm run check:data
import { products } from "../data/products.ts";
import { categories } from "../data/categories.ts";
import { collections } from "../data/collections.ts";
import { SIZE_SYSTEMS } from "../lib/sizes.ts";

const errors: string[] = [];
const seen = { id: new Set<string>(), slug: new Set<string>() };

for (const p of products) {
  const e = (msg: string) => errors.push(`${p.id} ${p.slug}: ${msg}`);

  if (seen.id.has(p.id)) e("duplicate id");
  if (seen.slug.has(p.slug)) e("duplicate slug");
  seen.id.add(p.id);
  seen.slug.add(p.slug);

  const cat = categories.find((c) => c.slug === p.category);
  if (!cat) e(`unknown category "${p.category}"`);
  else if (!cat.subcategories.some((s) => s.slug === p.type))
    e(`type "${p.type}" is not a subcategory of ${p.category}`);

  if (!Number.isInteger(p.price) || p.price <= 0) e("price must be a positive whole number");
  if (p.salePrice !== undefined && !(p.salePrice > 0 && p.salePrice < p.price))
    e("salePrice must be lower than price");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.createdAt) || isNaN(Date.parse(p.createdAt)))
    e("createdAt must be a valid YYYY-MM-DD date");
  if (!p.details.length || !p.fabric || !p.care.length) e("needs details, fabric and care");
  for (const slug of p.completeTheLook ?? [])
    if (!products.some((x) => x.slug === slug)) e(`completeTheLook: unknown product "${slug}"`);
  if (p.colours.length === 0) e("needs at least one colour");
  const allowed = SIZE_SYSTEMS[p.sizeSystem]?.sizes ?? [];
  const colourNames = new Set(p.colours.map((c) => c.name));
  const cells = new Set<string>();
  for (const v of p.variants) {
    if (!allowed.includes(v.size)) e(`size "${v.size}" not in ${p.sizeSystem} system`);
    if (!colourNames.has(v.colour)) e(`stock for unknown colour "${v.colour}"`);
    if (!Number.isInteger(v.stock) || v.stock < 0) e(`bad stock for ${v.colour} ${v.size}`);
    const k = `${v.colour}|${v.size}`;
    if (cells.has(k)) e(`stock listed twice for ${v.colour} ${v.size}`);
    cells.add(k);
  }
  for (const img of p.images)
    if (!colourNames.has(img.colour)) e(`image colour "${img.colour}" not in colours`);
  for (const c of colourNames)
    if (!p.images.some((i) => i.colour === c)) e(`no image for colour "${c}"`);

  for (const col of p.collections ?? [])
    if (!collections.some((c) => c.slug === col)) e(`unknown collection "${col}"`);
}

if (errors.length) {
  console.error(`${errors.length} problem(s) found:\n` + errors.join("\n"));
  process.exit(1);
}
console.log(`OK: ${products.length} products checked, no problems.`);
