// Filtering and sorting for product lists. Pure functions: no React, no URL
// handling, so the same logic can run on a server or against a database later.

import { currentPrice } from "./product-utils";
import { formatPKR } from "./format";
import { SIZE_SYSTEMS } from "./sizes";
import type { Fit, Product } from "./types";

export type FacetKey = "dept" | "type" | "size" | "colour" | "price" | "fit";
export type Selection = Record<FacetKey, string[]>;
export type SortKey = "newest" | "price-asc" | "price-desc" | "best";

export const FACET_KEYS: FacetKey[] = ["dept", "type", "size", "colour", "price", "fit"];

export const FACET_TITLES: Record<FacetKey, string> = {
  dept: "Department",
  type: "Category",
  size: "Size",
  colour: "Colour",
  price: "Price",
  fit: "Fit",
};

export const SORTS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
  { key: "best", label: "Best selling" },
];
export const DEFAULT_SORT: SortKey = "newest";

// Price bands in PKR, matched against the price the customer actually pays.
export const PRICE_BANDS = [
  { value: "under-2000", min: 0, max: 1999 },
  { value: "2000-3999", min: 2000, max: 3999 },
  { value: "4000-5999", min: 4000, max: 5999 },
  { value: "6000-plus", min: 6000, max: Infinity },
].map((b) => ({
  ...b,
  label:
    b.min === 0
      ? `Under ${formatPKR(b.max + 1)}`
      : b.max === Infinity
        ? `${formatPKR(b.min)} and above`
        : `${formatPKR(b.min)} – ${formatPKR(b.max + 1)}`,
}));

const FIT_ORDER: Fit[] = ["Slim", "Regular", "Relaxed", "Straight", "Wide-Leg", "Oversized"];
const SIZE_ORDER = Object.values(SIZE_SYSTEMS).flatMap((s) => s.sizes);

export const emptySelection = (): Selection => ({
  dept: [], type: [], size: [], colour: [], price: [], fit: [],
});

// ---------- matching ----------

function matches(p: Product, key: FacetKey, values: string[]): boolean {
  if (values.length === 0) return true;
  switch (key) {
    case "dept":
      return values.includes(p.category);
    case "type":
      return values.includes(p.type);
    case "size": // only sizes that are actually in stock
      return p.sizes.some((s) => s.stock > 0 && values.includes(s.size));
    case "colour":
      return p.colours.some((c) => values.includes(c.name));
    case "price": {
      const price = currentPrice(p);
      return PRICE_BANDS.some((b) => values.includes(b.value) && price >= b.min && price <= b.max);
    }
    case "fit":
      return values.includes(p.fit);
  }
}

// Apply every facet (optionally skipping one, for counting that facet's options).
export function applyFilters(products: Product[], sel: Selection, skip?: FacetKey) {
  return products.filter((p) =>
    FACET_KEYS.every((k) => k === skip || matches(p, k, sel[k])),
  );
}

// ---------- options ----------

export interface FacetOption {
  value: string;
  label: string;
  count: number; // products you'd see if you added this option
  hex?: string; // colour swatch
}

export interface Facet {
  key: FacetKey;
  title: string;
  options: FacetOption[];
}

function rawOptions(products: Product[], key: FacetKey): Omit<FacetOption, "count">[] {
  const seen = new Map<string, Omit<FacetOption, "count">>();
  const add = (value: string, label: string, hex?: string) => {
    if (!seen.has(value)) seen.set(value, { value, label, hex });
  };
  for (const p of products) {
    if (key === "dept") add(p.category, p.categoryName);
    if (key === "type") add(p.type, p.typeName);
    if (key === "size") p.sizes.forEach((s) => add(s.size, s.size));
    if (key === "colour") p.colours.forEach((c) => add(c.name, c.name, c.hex));
    if (key === "fit") add(p.fit, p.fit);
    if (key === "price") {
      const band = PRICE_BANDS.find((b) => currentPrice(p) >= b.min && currentPrice(p) <= b.max);
      if (band) add(band.value, band.label);
    }
  }
  const list = [...seen.values()];
  const order = (arr: string[]) => (o: { value: string }) => {
    const i = arr.indexOf(o.value);
    return i === -1 ? 999 : i;
  };
  if (key === "size") list.sort((a, b) => order(SIZE_ORDER)(a) - order(SIZE_ORDER)(b));
  if (key === "fit") list.sort((a, b) => order(FIT_ORDER)(a) - order(FIT_ORDER)(b));
  if (key === "price") {
    const bands = PRICE_BANDS.map((b) => b.value);
    list.sort((a, b) => order(bands)(a) - order(bands)(b));
  }
  if (key === "dept" || key === "type") list.sort((a, b) => a.label.localeCompare(b.label));
  return list;
}

// Facets worth showing for this list (2+ options), with live counts.
export function buildFacets(products: Product[], sel: Selection): Facet[] {
  return FACET_KEYS.flatMap((key) => {
    const options = rawOptions(products, key);
    if (options.length < 2) return [];
    const pool = applyFilters(products, sel, key);
    return [
      {
        key,
        title: FACET_TITLES[key],
        options: options.map((o) => ({
          ...o,
          count: pool.filter((p) => matches(p, key, [o.value])).length,
        })),
      },
    ];
  });
}

// ---------- sorting ----------

export function sortProducts(products: Product[], sort: SortKey): Product[] {
  const byNewest = (a: Product, b: Product) =>
    b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);
  const list = [...products];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => currentPrice(a) - currentPrice(b) || byNewest(a, b));
    case "price-desc":
      return list.sort((a, b) => currentPrice(b) - currentPrice(a) || byNewest(a, b));
    case "best":
      return list.sort(
        (a, b) =>
          (a.bestSellerRank ?? Infinity) - (b.bestSellerRank ?? Infinity) || byNewest(a, b),
      );
    default:
      return list.sort(byNewest);
  }
}

// ---------- URL <-> selection ----------

export function parseSelection(params: URLSearchParams): Selection {
  const sel = emptySelection();
  for (const k of FACET_KEYS) {
    const v = params.get(k);
    if (v) sel[k] = v.split(",").filter(Boolean);
  }
  return sel;
}

export function parseSort(params: URLSearchParams): SortKey {
  const s = params.get("sort");
  return SORTS.some((o) => o.key === s) ? (s as SortKey) : DEFAULT_SORT;
}

// Keeps any other params (e.g. ?q= on search) untouched.
export function toQueryString(params: URLSearchParams, sel: Selection, sort: SortKey) {
  const q = new URLSearchParams(params);
  for (const k of FACET_KEYS) {
    if (sel[k].length) q.set(k, sel[k].join(","));
    else q.delete(k);
  }
  if (sort === DEFAULT_SORT) q.delete("sort");
  else q.set("sort", sort);
  const s = q.toString().replace(/%2C/g, ",");
  return s ? `?${s}` : "";
}

export const selectionCount = (sel: Selection) =>
  FACET_KEYS.reduce((n, k) => n + sel[k].length, 0);
