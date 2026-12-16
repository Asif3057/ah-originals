"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import {
  FACET_KEYS,
  SORTS,
  applyFilters,
  buildFacets,
  emptySelection,
  parseSelection,
  parseSort,
  selectionCount,
  sortProducts,
  toQueryString,
  type Facet,
  type FacetKey,
  type Selection,
  type SortKey,
} from "@/lib/filters";
import ProductGrid from "./ProductGrid";
import { ChevronDownIcon, CloseIcon } from "./icons";

const label = "font-heading text-[11px] font-semibold tracking-[0.2em] uppercase";

// Filters + sorting + grid for any product list. State lives in the URL
// (?size=M,L&colour=Black&sort=price-asc) so filtered pages can be shared.
export default function ProductBrowser({ products }: { products: Product[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const sel = useMemo(() => parseSelection(params), [params]);
  const sort = parseSort(params);

  const facets = useMemo(() => buildFacets(products, sel), [products, sel]);
  const results = useMemo(() => sortProducts(applyFilters(products, sel), sort), [products, sel, sort]);
  const active = selectionCount(sel);

  // Instant URL update without a server round-trip (Next keeps useSearchParams in sync)
  function update(next: Selection, nextSort: SortKey = sort) {
    window.history.replaceState(null, "", pathname + toQueryString(params, next, nextSort));
  }
  const toggle = (key: FacetKey, value: string) => {
    const cur = sel[key];
    update({ ...sel, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] });
  };
  const clearAll = () => update(emptySelection());

  // When filtering by colour, show each card in that colour
  const colourFor = (p: Product) => p.colours.find((c) => sel.colour.includes(c.name))?.name;

  const [drawer, setDrawer] = useState(false);

  return (
    <div>
      {/* Mobile bar */}
      <div className="sticky top-16 z-20 -mx-5 flex items-center justify-between border-b border-black/10 bg-white px-5 py-3 lg:hidden">
        <button onClick={() => setDrawer(true)} className={`${label} flex items-center gap-2`}>
          <FilterIcon />
          Filter &amp; sort{active > 0 && ` (${active})`}
        </button>
        <span className="text-xs text-black/50">{results.length} products</span>
      </div>

      {/* Desktop bar */}
      <div className="hidden items-center justify-between gap-6 border-y border-black/10 py-3 lg:flex">
        <div className="flex flex-wrap items-center gap-1">
          {facets.map((f) => (
            <FacetDropdown key={f.key} facet={f} selected={sel[f.key]} onToggle={toggle} />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-6">
          <span className="text-xs text-black/50">{results.length} products</span>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-black/50">Sort by</span>
            <select
              value={sort}
              onChange={(e) => update(sel, e.target.value as SortKey)}
              className="cursor-pointer border-0 bg-transparent py-1 pr-1 text-sm font-medium outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Active filter chips */}
      {active > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {FACET_KEYS.flatMap((k) =>
            sel[k].map((v) => {
              const opt = facets.find((f) => f.key === k)?.options.find((o) => o.value === v);
              return (
                <button
                  key={`${k}-${v}`}
                  onClick={() => toggle(k, v)}
                  className="flex items-center gap-1.5 bg-sand px-3 py-1.5 text-xs hover:bg-ink hover:text-white"
                  aria-label={`Remove filter ${opt?.label ?? v}`}
                >
                  {opt?.label ?? v}
                  <CloseIcon className="h-3 w-3" />
                </button>
              );
            }),
          )}
          <button onClick={clearAll} className="px-2 text-xs underline underline-offset-2 hover:text-brown">
            Clear all
          </button>
        </div>
      )}

      {/* Results */}
      <div className="mt-6 lg:mt-8">
        {results.length > 0 ? (
          <ProductGrid products={results} colourFor={sel.colour.length ? colourFor : undefined} />
        ) : (
          <div className="py-20 text-center">
            <p className="text-sm text-black/60">No products match these filters.</p>
            <button
              onClick={clearAll}
              className="mt-6 bg-ink px-8 py-3 font-heading text-xs font-semibold tracking-[0.2em] text-white uppercase hover:bg-brown"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      <FilterDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        facets={facets}
        sel={sel}
        sort={sort}
        onToggle={toggle}
        onSort={(s) => update(sel, s)}
        onClear={clearAll}
        resultCount={results.length}
      />
    </div>
  );
}

// ---------- shared option list ----------

function FacetOptions({
  facet,
  selected,
  onToggle,
}: {
  facet: Facet;
  selected: string[];
  onToggle: (key: FacetKey, value: string) => void;
}) {
  if (facet.key === "size") {
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {facet.options.map((o) => {
          const on = selected.includes(o.value);
          const disabled = o.count === 0 && !on;
          return (
            <button
              key={o.value}
              onClick={() => onToggle(facet.key, o.value)}
              disabled={disabled}
              aria-pressed={on}
              className={`border px-1 py-2.5 text-xs transition-colors ${
                on
                  ? "border-ink bg-ink text-white"
                  : disabled
                    ? "border-black/5 text-black/25"
                    : "border-black/15 hover:border-ink"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <ul className="space-y-1">
      {facet.options.map((o) => {
        const on = selected.includes(o.value);
        const disabled = o.count === 0 && !on;
        return (
          <li key={o.value}>
            <label
              className={`flex cursor-pointer items-center gap-3 py-1.5 text-sm ${disabled ? "cursor-not-allowed text-black/30" : ""}`}
            >
              <input
                type="checkbox"
                checked={on}
                disabled={disabled}
                onChange={() => onToggle(facet.key, o.value)}
                className="h-4 w-4 accent-ink"
              />
              {o.hex && (
                <span className="h-4 w-4 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: o.hex }} />
              )}
              <span className="flex-1">{o.label}</span>
              <span className="text-xs text-black/40">{o.count}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

// ---------- desktop dropdown ----------

function FacetDropdown({
  facet,
  selected,
  onToggle,
}: {
  facet: Facet;
  selected: string[];
  onToggle: (key: FacetKey, value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`flex items-center gap-1.5 px-3 py-2 text-sm hover:bg-sand ${open ? "bg-sand" : ""}`}
      >
        {facet.title}
        {selected.length > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] text-white">
            {selected.length}
          </span>
        )}
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute top-full left-0 z-30 mt-1 max-h-96 w-72 overflow-y-auto border border-black/10 bg-white p-4 shadow-[0_12px_40px_rgba(0,0,0,0.12)]">
          <FacetOptions facet={facet} selected={selected} onToggle={onToggle} />
        </div>
      )}
    </div>
  );
}

// ---------- mobile drawer ----------

function FilterDrawer({
  open,
  onClose,
  facets,
  sel,
  sort,
  onToggle,
  onSort,
  onClear,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  facets: Facet[];
  sel: Selection;
  sort: SortKey;
  onToggle: (key: FacetKey, value: string) => void;
  onSort: (s: SortKey) => void;
  onClear: () => void;
  resultCount: number;
}) {
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <div className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none invisible"}`} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Filter and sort"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-black/10 px-5">
          <p className={label}>Filter &amp; sort</p>
          <button onClick={onClose} aria-label="Close filters" className="-mr-2 p-2">
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          <details open className="border-b border-black/10 py-4">
            <summary className={`${label} flex cursor-pointer list-none items-center justify-between`}>
              Sort by <ChevronDownIcon className="h-4 w-4" />
            </summary>
            <div className="mt-3 space-y-1">
              {SORTS.map((s) => (
                <label key={s.key} className="flex cursor-pointer items-center gap-3 py-1.5 text-sm">
                  <input
                    type="radio"
                    name="sort"
                    checked={sort === s.key}
                    onChange={() => onSort(s.key)}
                    className="h-4 w-4 accent-ink"
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </details>

          {facets.map((f) => (
            <details key={f.key} open={sel[f.key].length > 0} className="border-b border-black/10 py-4">
              <summary className={`${label} flex cursor-pointer list-none items-center justify-between`}>
                <span>
                  {f.title}
                  {sel[f.key].length > 0 && ` (${sel[f.key].length})`}
                </span>
                <ChevronDownIcon className="h-4 w-4" />
              </summary>
              <div className="mt-3">
                <FacetOptions facet={f} selected={sel[f.key]} onToggle={onToggle} />
              </div>
            </details>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-black/10 p-5">
          <button onClick={onClear} className={`${label} border border-ink py-4`}>
            Clear all
          </button>
          <button onClick={onClose} className={`${label} bg-ink py-4 text-white`}>
            Show {resultCount}
          </button>
        </div>
      </div>
    </div>
  );
}

function FilterIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  );
}
