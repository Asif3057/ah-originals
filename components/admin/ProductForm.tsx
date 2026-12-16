"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteProduct, saveProduct } from "@/lib/admin/actions/products";
import { slugify, type ProductErrors, type ProductInput } from "@/lib/admin/product-input";
import { formatPKR } from "@/lib/format";
import { SIZE_SYSTEMS, type SizeSystemKey } from "@/lib/sizes";
import { FITS, GENDERS, type Category } from "@/lib/types";
import { btn, btnDanger, btnOutline, card, input, inputBase, label } from "./ui";

export interface ProductFormInitial {
  id?: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  type: string;
  gender: string;
  fit: string;
  price: string;
  salePrice: string;
  sizeSystem: SizeSystemKey;
  colours: { name: string; hex: string }[];
  stock: Record<string, Record<string, number>>; // saved stock: colour name → size → units
  details: string;
  fabric: string;
  care: string;
  collections: string[];
  completeTheLook: string;
  isNew: boolean;
  published: boolean;
  bestSellerRank: string;
}

interface ColourRow {
  key: string;
  name: string;
  hex: string;
  previousName?: string; // set for colours that are already saved
}

const GENDER_LABELS: Record<string, string> = {
  men: "Men",
  women: "Women",
  boys: "Boys",
  girls: "Girls",
  unisex: "Unisex",
};

let keySeq = 0;
const newKey = () => `c${++keySeq}`;

export default function ProductForm({
  initial,
  categories,
  collections,
}: {
  initial: ProductFormInitial;
  categories: Category[];
  collections: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const editing = Boolean(initial.id);
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<ProductErrors>({});
  const [notice, setNotice] = useState<string | null>(null);

  const [f, setF] = useState(() => ({
    name: initial.name,
    slug: initial.slug,
    description: initial.description,
    category: initial.category,
    type: initial.type,
    gender: initial.gender,
    fit: initial.fit,
    price: initial.price,
    salePrice: initial.salePrice,
    sizeSystem: initial.sizeSystem,
    details: initial.details,
    fabric: initial.fabric,
    care: initial.care,
    collections: initial.collections,
    completeTheLook: initial.completeTheLook,
    isNew: initial.isNew,
    published: initial.published,
    bestSellerRank: initial.bestSellerRank,
  }));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setNotice(null);
  };
  const [slugTouched, setSlugTouched] = useState(editing);

  const [colours, setColours] = useState<ColourRow[]>(() =>
    initial.colours.length
      ? initial.colours.map((c) => ({ key: newKey(), name: c.name, hex: c.hex, previousName: c.name }))
      : [{ key: newKey(), name: "", hex: "#111111" }],
  );
  // Stock being edited: colour row key → size → text in the box
  const [stock, setStock] = useState<Record<string, Record<string, string>>>(() => {
    const out: Record<string, Record<string, string>> = {};
    for (const c of colours) {
      out[c.key] = {};
      for (const [size, n] of Object.entries(initial.stock[c.previousName ?? ""] ?? {})) out[c.key][size] = String(n);
    }
    return out;
  });

  const category = categories.find((c) => c.slug === f.category);
  const system = SIZE_SYSTEMS[f.sizeSystem];
  const priceNum = Number(f.price);
  const saleNum = Number(f.salePrice);
  const pct = f.salePrice && saleNum > 0 && saleNum < priceNum ? Math.floor(((priceNum - saleNum) / priceNum) * 100) : 0;

  const totals = useMemo(() => {
    const byColour: Record<string, number> = {};
    let all = 0;
    for (const c of colours) {
      const n = system.sizes.reduce((sum, s) => sum + (Number(stock[c.key]?.[s]) || 0), 0);
      byColour[c.key] = n;
      all += n;
    }
    return { byColour, all };
  }, [colours, stock, system]);

  function setCell(key: string, size: string, value: string) {
    if (!/^\d{0,6}$/.test(value)) return;
    setStock((prev) => ({ ...prev, [key]: { ...prev[key], [size]: value } }));
    setNotice(null);
  }

  function fillRow(key: string) {
    const v = window.prompt("Set every size in this colour to how many units?", "0");
    if (v === null || !/^\d{1,6}$/.test(v.trim())) return;
    setStock((prev) => ({ ...prev, [key]: Object.fromEntries(system.sizes.map((s) => [s, v.trim()])) }));
  }

  function updateColour(key: string, patch: Partial<ColourRow>) {
    setColours((prev) => prev.map((c) => (c.key === key ? { ...c, ...patch } : c)));
    setNotice(null);
  }

  function removeColour(row: ColourRow) {
    if (row.previousName && !window.confirm(`Remove ${row.name || "this colour"}? Its stock and photos are deleted when you save.`)) return;
    setColours((prev) => prev.filter((c) => c.key !== row.key));
  }

  function moveColour(i: number, dir: -1 | 1) {
    setColours((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function onCategory(slug: string) {
    const c = categories.find((x) => x.slug === slug);
    setF((prev) => ({
      ...prev,
      category: slug,
      type: c?.subcategories.some((s) => s.slug === prev.type) ? prev.type : (c?.subcategories[0]?.slug ?? ""),
    }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload: ProductInput = {
      id: initial.id,
      ...f,
      colours: colours.map((c) => ({ name: c.name.trim(), hex: c.hex, previousName: c.previousName })),
      variants: colours.flatMap((c) =>
        system.sizes.map((size) => {
          const saved = c.previousName !== undefined ? initial.stock[c.previousName]?.[size] : undefined;
          return {
            colour: c.name.trim(),
            previousColour: c.previousName,
            size,
            stock: Number(stock[c.key]?.[size]) || 0,
            original: saved,
          };
        }),
      ),
    };
    setErrors({});
    startTransition(async () => {
      const res = await saveProduct(payload);
      if (!res.ok) {
        setErrors(res.errors);
        setNotice(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      // Reload with the saved data (fresh stock figures for the next edit)
      router.replace(`/admin/products/${res.id}?${editing ? "saved" : "created"}=${Date.now()}`);
      router.refresh();
    });
  }

  function onDelete() {
    if (!initial.id) return;
    if (!window.confirm(`Delete "${initial.name}" for good? Its photos are deleted too. Past orders keep their details.`)) return;
    startTransition(async () => {
      const res = await deleteProduct(initial.id!);
      if (res && !res.ok) setErrors({ form: res.error });
    });
  }

  const err = (k: keyof ProductErrors) =>
    errors[k] ? <p className="mt-1 text-xs font-medium text-ink">⚠ {errors[k]}</p> : null;
  const errCount = Object.keys(errors).length;

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {errCount > 0 && (
        <div role="alert" className="border border-ink p-4 text-sm">
          {errors.form ?? `Please fix the ${errCount === 1 ? "field" : `${errCount} fields`} marked ⚠ below.`}
        </div>
      )}

      {/* Basics */}
      <section className={card}>
        <h2 className="text-sm font-semibold">Basics</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className={label}>Name</span>
            <input
              className={`${input} mt-1`}
              value={f.name}
              maxLength={120}
              onChange={(e) => {
                set("name", e.target.value);
                if (!slugTouched) setF((prev) => ({ ...prev, name: e.target.value, slug: slugify(e.target.value) }));
              }}
            />
            {err("name")}
          </label>
          <label className="block">
            <span className={label}>URL name</span>
            <div className="mt-1 flex items-center border border-black/20 bg-white text-sm focus-within:border-ink">
              <span className="pl-3 text-black/40">/product/</span>
              <input
                className="min-w-0 flex-1 py-2 pr-3 outline-none"
                value={f.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase());
                }}
              />
            </div>
            {editing && f.slug !== initial.slug && (
              <p className="mt-1 text-xs text-brown">Changing this breaks old links to the product.</p>
            )}
            {err("slug")}
          </label>
          <label className="block md:col-span-2">
            <span className={label}>Description</span>
            <textarea
              className={`${input} mt-1`}
              rows={3}
              maxLength={2000}
              value={f.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </label>
        </div>
      </section>

      {/* Category */}
      <section className={card}>
        <h2 className="text-sm font-semibold">Category</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className={label}>Category</span>
            <select className={`${input} mt-1`} value={f.category} onChange={(e) => onCategory(e.target.value)}>
              <option value="">Choose…</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                  {c.active ? "" : " (switched off)"}
                </option>
              ))}
            </select>
            {err("category")}
          </label>
          <label className="block">
            <span className={label}>Type</span>
            <select
              className={`${input} mt-1`}
              value={f.type}
              onChange={(e) => set("type", e.target.value)}
              disabled={!category}
            >
              {!category?.subcategories.length && <option value="">Add types in Categories first</option>}
              {category?.subcategories.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
            {err("type")}
          </label>
          <label className="block">
            <span className={label}>Who it&apos;s for</span>
            <select className={`${input} mt-1`} value={f.gender} onChange={(e) => set("gender", e.target.value)}>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {GENDER_LABELS[g]}
                </option>
              ))}
            </select>
            {err("gender")}
          </label>
          <label className="block">
            <span className={label}>Fit</span>
            <select className={`${input} mt-1`} value={f.fit} onChange={(e) => set("fit", e.target.value)}>
              {FITS.map((x) => (
                <option key={x} value={x}>
                  {x} Fit
                </option>
              ))}
            </select>
            {err("fit")}
          </label>
        </div>
        {category && !category.active && (
          <p className="mt-3 text-xs text-brown">
            {category.name} is switched off, so this product stays hidden until you switch the category on.
          </p>
        )}
      </section>

      {/* Price */}
      <section className={card}>
        <h2 className="text-sm font-semibold">Price</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:max-w-xl">
          <label className="block">
            <span className={label}>Price (Rs.)</span>
            <input
              className={`${input} mt-1`}
              inputMode="numeric"
              value={f.price}
              onChange={(e) => /^\d{0,8}$/.test(e.target.value) && set("price", e.target.value)}
              placeholder="4990"
            />
            {err("price")}
          </label>
          <label className="block">
            <span className={label}>Sale price (Rs.), optional</span>
            <input
              className={`${input} mt-1`}
              inputMode="numeric"
              value={f.salePrice}
              onChange={(e) => /^\d{0,8}$/.test(e.target.value) && set("salePrice", e.target.value)}
              placeholder="Leave empty if not on sale"
            />
            {pct > 0 && (
              <p className="mt-1 text-xs text-black/60">
                Shows as <span className="text-sale">{formatPKR(saleNum)}</span>{" "}
                <span className="line-through">{formatPKR(priceNum)}</span>, <span className="text-sale">-{pct}%</span>
              </p>
            )}
            {err("salePrice")}
          </label>
        </div>
      </section>

      {/* Sizes, colours and stock */}
      <section className={card}>
        <h2 className="text-sm font-semibold">Sizes, colours and stock</h2>

        <fieldset className="mt-4">
          <legend className={label}>Size system</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(SIZE_SYSTEMS).map((s) => (
              <label
                key={s.key}
                className={`flex cursor-pointer gap-3 border p-3 text-sm ${
                  f.sizeSystem === s.key ? "border-ink" : "border-black/15 hover:border-black/40"
                }`}
              >
                <input
                  type="radio"
                  name="sizeSystem"
                  checked={f.sizeSystem === s.key}
                  onChange={() => set("sizeSystem", s.key)}
                  className="mt-0.5 accent-ink"
                />
                <span>
                  <span className="font-medium">{s.name}</span>
                  <span className="block text-xs text-black/50">
                    {s.sizes.length > 8 ? `${s.sizes[0]} to ${s.sizes.at(-1)}` : s.sizes.join(", ")}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {editing && f.sizeSystem !== initial.sizeSystem && (
            <p className="mt-2 text-xs text-brown">
              Stock for the old sizes is removed when you save. Enter stock for the new sizes below.
            </p>
          )}
          {err("sizeSystem")}
        </fieldset>

        <div className="mt-6">
          <p className={label}>Colours and stock per size</p>
          {err("colours")}
          {err("variants")}
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-max border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs text-black/50">
                  <th className="py-2 pr-3 font-medium">Colour</th>
                  {system.sizes.map((s) => (
                    <th key={s} className="w-16 px-1 py-2 text-center font-medium">
                      {s}
                    </th>
                  ))}
                  <th className="px-2 py-2 text-right font-medium">Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {colours.map((c, i) => (
                  <tr key={c.key} className="border-t border-black/10">
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={c.hex}
                          onChange={(e) => updateColour(c.key, { hex: e.target.value.toUpperCase() })}
                          aria-label={`Swatch for ${c.name || "new colour"}`}
                          className="h-9 w-9 shrink-0 cursor-pointer border border-black/20 bg-white p-0.5"
                        />
                        <input
                          className={`${inputBase} w-36`}
                          value={c.name}
                          maxLength={40}
                          placeholder="e.g. Black"
                          aria-label="Colour name"
                          onChange={(e) => updateColour(c.key, { name: e.target.value })}
                        />
                      </div>
                    </td>
                    {system.sizes.map((s) => (
                      <td key={s} className="px-1 py-2">
                        <input
                          className="w-16 border border-black/20 px-2 py-2 text-center text-sm outline-none focus:border-ink"
                          inputMode="numeric"
                          value={stock[c.key]?.[s] ?? ""}
                          placeholder="0"
                          aria-label={`Stock for ${c.name || "colour"} ${s}`}
                          onChange={(e) => setCell(c.key, s, e.target.value)}
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-right tabular-nums">{totals.byColour[c.key]}</td>
                    <td className="py-2 pl-2">
                      <div className="flex gap-1 text-xs">
                        <button type="button" onClick={() => fillRow(c.key)} className="px-1.5 py-1 text-black/60 hover:text-ink" title="Set all sizes">
                          Fill
                        </button>
                        <button type="button" onClick={() => moveColour(i, -1)} disabled={i === 0} className="px-1.5 py-1 text-black/60 hover:text-ink disabled:opacity-30" aria-label="Move up">
                          ↑
                        </button>
                        <button type="button" onClick={() => moveColour(i, 1)} disabled={i === colours.length - 1} className="px-1.5 py-1 text-black/60 hover:text-ink disabled:opacity-30" aria-label="Move down">
                          ↓
                        </button>
                        <button type="button" onClick={() => removeColour(c)} disabled={colours.length === 1} className="px-1.5 py-1 text-black/60 hover:text-ink disabled:opacity-30">
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              className={btnOutline}
              disabled={colours.length >= 12}
              onClick={() => setColours((prev) => [...prev, { key: newKey(), name: "", hex: "#E9E1D6" }])}
            >
              + Add colour
            </button>
            <p className="text-xs text-black/60">
              Total in stock: <span className="font-medium text-ink">{totals.all}</span>
            </p>
          </div>
          <p className="mt-3 text-xs text-black/50">
            The first colour is the one shown first in the shop. Orders reduce stock automatically; if an order comes in
            while this page is open, saving keeps it counted.
          </p>
        </div>
      </section>

      {/* Details */}
      <section className={card}>
        <h2 className="text-sm font-semibold">Details, fabric and care</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className={label}>Details (one per line)</span>
            <textarea className={`${input} mt-1`} rows={5} value={f.details} onChange={(e) => set("details", e.target.value)} />
          </label>
          <label className="block">
            <span className={label}>Care (one per line)</span>
            <textarea className={`${input} mt-1`} rows={5} value={f.care} onChange={(e) => set("care", e.target.value)} />
          </label>
          <label className="block md:col-span-2">
            <span className={label}>Fabric</span>
            <input
              className={`${input} mt-1`}
              value={f.fabric}
              maxLength={300}
              placeholder="e.g. 80% cotton, 20% polyester fleece"
              onChange={(e) => set("fabric", e.target.value)}
            />
          </label>
        </div>
      </section>

      {/* Placement */}
      <section className={card}>
        <h2 className="text-sm font-semibold">In the shop</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <fieldset>
            <legend className={label}>Collections</legend>
            <div className="mt-2 space-y-2">
              {collections.map((c) => (
                <label key={c.slug} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="accent-ink"
                    checked={f.collections.includes(c.slug)}
                    onChange={(e) =>
                      set(
                        "collections",
                        e.target.checked ? [...f.collections, c.slug] : f.collections.filter((x) => x !== c.slug),
                      )
                    }
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-ink" checked={f.published} onChange={(e) => set("published", e.target.checked)} />
              <span>
                <span className="font-medium">Visible in the shop</span>
                <span className="block text-xs text-black/50">Untick to keep it as a hidden draft</span>
              </span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-ink" checked={f.isNew} onChange={(e) => set("isNew", e.target.checked)} />
              <span>
                <span className="font-medium">Show &ldquo;New&rdquo; badge</span>
                <span className="block text-xs text-black/50">Also lists it under New In</span>
              </span>
            </label>
            <label className="block">
              <span className={label}>Best seller position (optional)</span>
              <input
                className={`${inputBase} mt-1 block w-32`}
                inputMode="numeric"
                value={f.bestSellerRank}
                placeholder="e.g. 1"
                onChange={(e) => /^\d{0,4}$/.test(e.target.value) && set("bestSellerRank", e.target.value)}
              />
              {err("bestSellerRank")}
            </label>
            <label className="block">
              <span className={label}>Complete the Look (optional)</span>
              <input
                className={`${input} mt-1`}
                value={f.completeTheLook}
                placeholder="other product URL names, separated by commas"
                onChange={(e) => set("completeTheLook", e.target.value)}
              />
              <span className="mt-1 block text-xs text-black/50">Leave empty to pick matching items automatically.</span>
              {err("completeTheLook")}
            </label>
          </div>
        </div>
      </section>

      {/* Actions */}
      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-3 border-t border-black/10 bg-white/95 px-5 py-4 backdrop-blur md:mx-0 md:px-0">
        <button type="submit" className={btn} disabled={pending}>
          {pending ? "Saving…" : editing ? "Save changes" : "Create product"}
        </button>
        {notice && (
          <p role="status" className="text-sm text-black/70">
            ✓ {notice}
          </p>
        )}
        {editing && (
          <>
            <a href={`/product/${initial.slug}`} target="_blank" rel="noreferrer" className="text-xs text-black/60 underline underline-offset-2 hover:text-ink">
              View in shop ↗
            </a>
            <button type="button" onClick={onDelete} disabled={pending} className={`${btnDanger} ml-auto`}>
              Delete product
            </button>
          </>
        )}
      </div>
    </form>
  );
}
