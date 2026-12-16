"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  addSubcategory,
  createCategory,
  deleteCategory,
  deleteSubcategory,
  moveCategory,
  moveSubcategory,
  renameSubcategory,
  setCategoryActive,
  updateCategory,
} from "@/lib/admin/actions/categories";
import { slugify } from "@/lib/admin/product-input";
import type { Category } from "@/lib/types";
import { btn, btnOutline, card, input, inputBase, label } from "./ui";

type Result = { ok: boolean; error?: string };

// Runs an action and shows its error, refreshing the page afterwards.
function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<Result>, onOk?: () => void) => {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong");
      else onOk?.();
      router.refresh();
    });
  };
  return { pending, error, run };
}

export default function CategoryManager({
  categories,
  productCounts,
  typeCounts,
}: {
  categories: Category[];
  productCounts: Record<string, number>;
  typeCounts: Record<string, number>; // "category/type" → products
}) {
  return (
    <div className="space-y-4">
      {categories.map((c, i) => (
        <CategoryCard
          key={c.slug}
          category={c}
          count={productCounts[c.slug] ?? 0}
          typeCounts={typeCounts}
          first={i === 0}
          last={i === categories.length - 1}
        />
      ))}
      <NewCategory />
    </div>
  );
}

function CategoryCard({
  category: c,
  count,
  typeCounts,
  first,
  last,
}: {
  category: Category;
  count: number;
  typeCounts: Record<string, number>;
  first: boolean;
  last: boolean;
}) {
  const { pending, error, run } = useAction();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(c.name);
  const [description, setDescription] = useState(c.description);

  return (
    <section className={`${card} ${pending ? "opacity-60" : ""}`} aria-busy={pending}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="font-heading text-base font-semibold tracking-[0.15em] uppercase">{c.name}</h2>
            <span className={`px-2 py-0.5 text-[11px] font-medium ${c.active ? "bg-ink text-white" : "bg-black/5 text-black/60"}`}>
              {c.active ? "On: in the shop" : "Off: hidden"}
            </span>
          </div>
          <p className="mt-1 text-xs text-black/50">
            /{c.slug} · {count} {count === 1 ? "product" : "products"}
          </p>
          {!editing && c.description && <p className="mt-2 max-w-xl text-sm text-black/70">{c.description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={c.active ? btnOutline : btn}
            disabled={pending}
            onClick={() => {
              if (c.active && !window.confirm(`Switch off ${c.name}? It disappears from the menu and its products are hidden.`)) return;
              run(() => setCategoryActive(c.slug, !c.active));
            }}
          >
            {c.active ? "Switch off" : "Switch on"}
          </button>
          <button type="button" className={btnOutline} disabled={pending} onClick={() => setEditing((v) => !v)}>
            {editing ? "Close" : "Edit"}
          </button>
          <button type="button" className="px-2 py-2 text-black/60 hover:text-ink disabled:opacity-30" disabled={first || pending} onClick={() => run(() => moveCategory(c.slug, -1))} aria-label={`Move ${c.name} up`}>
            ↑
          </button>
          <button type="button" className="px-2 py-2 text-black/60 hover:text-ink disabled:opacity-30" disabled={last || pending} onClick={() => run(() => moveCategory(c.slug, 1))} aria-label={`Move ${c.name} down`}>
            ↓
          </button>
        </div>
      </div>

      {c.active && count === 0 && (
        <p className="mt-3 text-xs text-brown">This category is on but has no products yet, so its page is empty.</p>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-medium">⚠ {error}</p>}

      {editing && (
        <div className="mt-4 grid gap-3 border-t border-black/10 pt-4 md:grid-cols-2">
          <label className="block">
            <span className={label}>Name</span>
            <input className={`${input} mt-1`} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block md:col-span-2">
            <span className={label}>Description (shown at the top of the category page)</span>
            <input className={`${input} mt-1`} value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2 md:col-span-2">
            <button type="button" className={btn} disabled={pending} onClick={() => run(() => updateCategory(c.slug, { name, description }), () => setEditing(false))}>
              Save
            </button>
            {count === 0 && (
              <button
                type="button"
                className={btnOutline}
                disabled={pending}
                onClick={() => window.confirm(`Delete ${c.name} and its types for good?`) && run(() => deleteCategory(c.slug))}
              >
                Delete category
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 border-t border-black/10 pt-4">
        <p className={label}>Types in {c.name}</p>
        <ul className="mt-2 divide-y divide-black/5">
          {c.subcategories.map((s, i) => (
            <TypeRow
              key={s.slug}
              categorySlug={c.slug}
              sub={s}
              count={typeCounts[`${c.slug}/${s.slug}`] ?? 0}
              first={i === 0}
              last={i === c.subcategories.length - 1}
            />
          ))}
        </ul>
        {c.subcategories.length === 0 && <p className="mt-1 text-xs text-black/50">No types yet. Add one so products can go in this category.</p>}
        <NewType categorySlug={c.slug} />
      </div>
    </section>
  );
}

function TypeRow({
  categorySlug,
  sub,
  count,
  first,
  last,
}: {
  categorySlug: string;
  sub: { slug: string; name: string };
  count: number;
  first: boolean;
  last: boolean;
}) {
  const { pending, error, run } = useAction();
  const [name, setName] = useState(sub.name);
  const changed = name.trim() !== sub.name;

  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <input className={`${inputBase} w-44`} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label={`Name of ${sub.name}`} />
        <span className="text-xs text-black/50">
          /{categorySlug}/{sub.slug} · {count} {count === 1 ? "product" : "products"}
        </span>
        <span className="ml-auto flex items-center gap-1 text-xs">
          {changed && (
            <button type="button" className={btnOutline} disabled={pending} onClick={() => run(() => renameSubcategory(categorySlug, sub.slug, name))}>
              Save name
            </button>
          )}
          <button type="button" className="px-1.5 py-1 text-black/60 hover:text-ink disabled:opacity-30" disabled={first || pending} onClick={() => run(() => moveSubcategory(categorySlug, sub.slug, -1))} aria-label={`Move ${sub.name} up`}>
            ↑
          </button>
          <button type="button" className="px-1.5 py-1 text-black/60 hover:text-ink disabled:opacity-30" disabled={last || pending} onClick={() => run(() => moveSubcategory(categorySlug, sub.slug, 1))} aria-label={`Move ${sub.name} down`}>
            ↓
          </button>
          <button
            type="button"
            className="px-1.5 py-1 text-black/60 underline underline-offset-2 hover:text-ink disabled:opacity-30"
            disabled={pending || count > 0}
            title={count > 0 ? "Products use this type" : undefined}
            onClick={() => window.confirm(`Delete the type ${sub.name}?`) && run(() => deleteSubcategory(categorySlug, sub.slug))}
          >
            Delete
          </button>
        </span>
      </div>
      {error && <p role="alert" className="mt-1 text-xs font-medium">⚠ {error}</p>}
    </li>
  );
}

function NewType({ categorySlug }: { categorySlug: string }) {
  const { pending, error, run } = useAction();
  const [name, setName] = useState("");
  return (
    <form
      className="mt-3 flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addSubcategory(categorySlug, { name, slug: slugify(name) }), () => setName(""));
      }}
    >
      <input className={`${inputBase} w-44`} value={name} maxLength={40} placeholder="New type, e.g. Shirts" onChange={(e) => setName(e.target.value)} aria-label="New type name" />
      <button className={btnOutline} disabled={pending || !name.trim()}>
        + Add type
      </button>
      {name.trim() && <span className="text-xs text-black/50">/{categorySlug}/{slugify(name)}</span>}
      {error && <p role="alert" className="w-full text-xs font-medium">⚠ {error}</p>}
    </form>
  );
}

function NewCategory() {
  const { pending, error, run } = useAction();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");

  return (
    <form
      className={card}
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => createCategory({ name, slug, description }),
          () => {
            setName("");
            setSlug("");
            setSlugTouched(false);
            setDescription("");
          },
        );
      }}
    >
      <h2 className="text-sm font-semibold">Add a category</h2>
      <p className="mt-1 text-xs text-black/50">New categories start switched off. Add types and products, then switch it on.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <label className="block">
          <span className={label}>Name</span>
          <input
            className={`${input} mt-1`}
            value={name}
            maxLength={40}
            placeholder="e.g. Accessories"
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
          />
        </label>
        <label className="block">
          <span className={label}>URL name</span>
          <input
            className={`${input} mt-1`}
            value={slug}
            maxLength={40}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
          />
        </label>
        <label className="block">
          <span className={label}>Description</span>
          <input className={`${input} mt-1`} value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
        </label>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-medium">⚠ {error}</p>}
      <button className={`${btn} mt-4`} disabled={pending || !name.trim()}>
        Add category
      </button>
    </form>
  );
}
