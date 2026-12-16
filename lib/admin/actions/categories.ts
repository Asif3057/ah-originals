"use server";

import { revalidatePath, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { supabase } from "@/lib/supabase/server";
import { requireAdmin } from "../auth";
import { SLUG_RE } from "../product-input";

type Result = { ok: true } | { ok: false; error: string };

// Paths the shop already uses; a category can't take these as its URL name
const RESERVED = new Set([
  "admin", "api", "account", "cart", "checkout", "collections", "new-in", "pages",
  "product", "sale", "search", "shop", "wishlist", "products", "placeholders", "home",
]);

function refresh(): Result {
  updateTag(CATALOG_TAG);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

function fail(error: { code?: string; message?: string } | null, fallback: string): Result {
  if (error?.code === "23505") return { ok: false, error: "That URL name is already used" };
  if (error?.code === "23503") return { ok: false, error: "Products still use this. Move or delete those products first." };
  console.error(fallback, error);
  return { ok: false, error: fallback };
}

const clean = (s: unknown, max: number) => String(s ?? "").trim().slice(0, max);

async function nextOrder(table: "categories" | "subcategories", categorySlug?: string) {
  let q = supabase().from(table).select("sort_order").order("sort_order", { ascending: false }).limit(1);
  if (categorySlug) q = q.eq("category_slug", categorySlug);
  const { data } = await q.maybeSingle();
  return (data?.sort_order ?? 0) + 1;
}

// ---------- categories ----------

export async function createCategory(input: { name: string; slug: string; description: string }): Promise<Result> {
  await requireAdmin();
  const name = clean(input.name, 40);
  const slug = clean(input.slug, 40);
  if (!name) return { ok: false, error: "Enter a name" };
  if (!SLUG_RE.test(slug)) return { ok: false, error: "URL name: lowercase letters, numbers and dashes only" };
  if (RESERVED.has(slug)) return { ok: false, error: `"${slug}" is already a page of the shop. Choose another URL name` };
  const { error } = await supabase().from("categories").insert({
    slug,
    name,
    description: clean(input.description, 300),
    active: false, // new categories start switched off
    sort_order: await nextOrder("categories"),
  });
  return error ? fail(error, "Couldn't create the category") : refresh();
}

export async function updateCategory(slug: string, input: { name: string; description: string }): Promise<Result> {
  await requireAdmin();
  const name = clean(input.name, 40);
  if (!name) return { ok: false, error: "Enter a name" };
  const { error } = await supabase()
    .from("categories")
    .update({ name, description: clean(input.description, 300) })
    .eq("slug", slug);
  return error ? fail(error, "Couldn't save the category") : refresh();
}

export async function setCategoryActive(slug: string, active: boolean): Promise<Result> {
  await requireAdmin();
  const { error } = await supabase().from("categories").update({ active: Boolean(active) }).eq("slug", slug);
  return error ? fail(error, "Couldn't change the category") : refresh();
}

export async function deleteCategory(slug: string): Promise<Result> {
  await requireAdmin();
  const { error } = await supabase().from("categories").delete().eq("slug", slug);
  return error ? fail(error, "Couldn't delete the category") : refresh();
}

async function reorder(table: "categories" | "subcategories", keys: string[], categorySlug?: string) {
  const db = supabase();
  const results = await Promise.all(
    keys.map((slug, i) => {
      let q = db.from(table).update({ sort_order: i + 1 }).eq("slug", slug);
      if (categorySlug) q = q.eq("category_slug", categorySlug);
      return q;
    }),
  );
  return results.find((r) => r.error)?.error ?? null;
}

function swap(list: string[], slug: string, dir: -1 | 1) {
  const i = list.indexOf(slug);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return null;
  [list[i], list[j]] = [list[j], list[i]];
  return list;
}

export async function moveCategory(slug: string, dir: -1 | 1): Promise<Result> {
  await requireAdmin();
  const { data } = await supabase().from("categories").select("slug").order("sort_order").order("name");
  const list = swap((data ?? []).map((c) => c.slug as string), slug, dir);
  if (!list) return { ok: true };
  const error = await reorder("categories", list);
  return error ? fail(error, "Couldn't reorder") : refresh();
}

// ---------- types (subcategories) ----------

export async function addSubcategory(categorySlug: string, input: { name: string; slug: string }): Promise<Result> {
  await requireAdmin();
  const name = clean(input.name, 40);
  const slug = clean(input.slug, 40);
  if (!name) return { ok: false, error: "Enter a name" };
  if (!SLUG_RE.test(slug)) return { ok: false, error: "URL name: lowercase letters, numbers and dashes only" };
  const { error } = await supabase().from("subcategories").insert({
    category_slug: categorySlug,
    slug,
    name,
    sort_order: await nextOrder("subcategories", categorySlug),
  });
  return error ? fail(error, "Couldn't add the type") : refresh();
}

export async function renameSubcategory(categorySlug: string, slug: string, name: string): Promise<Result> {
  await requireAdmin();
  const n = clean(name, 40);
  if (!n) return { ok: false, error: "Enter a name" };
  const { error } = await supabase()
    .from("subcategories")
    .update({ name: n })
    .eq("category_slug", categorySlug)
    .eq("slug", slug);
  return error ? fail(error, "Couldn't rename") : refresh();
}

export async function deleteSubcategory(categorySlug: string, slug: string): Promise<Result> {
  await requireAdmin();
  const { error } = await supabase().from("subcategories").delete().eq("category_slug", categorySlug).eq("slug", slug);
  return error ? fail(error, "Couldn't delete the type") : refresh();
}

export async function moveSubcategory(categorySlug: string, slug: string, dir: -1 | 1): Promise<Result> {
  await requireAdmin();
  const { data } = await supabase()
    .from("subcategories")
    .select("slug")
    .eq("category_slug", categorySlug)
    .order("sort_order")
    .order("name");
  const list = swap((data ?? []).map((s) => s.slug as string), slug, dir);
  if (!list) return { ok: true };
  const error = await reorder("subcategories", list, categorySlug);
  return error ? fail(error, "Couldn't reorder") : refresh();
}
