"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { collections } from "@/data/collections";
import { CATALOG_TAG } from "@/lib/catalog";
import { sniffImage } from "@/lib/orders";
import { SIZE_SYSTEMS, type SizeSystemKey } from "@/lib/sizes";
import { FITS, GENDERS } from "@/lib/types";
import { PRODUCT_BUCKET, supabase } from "@/lib/supabase/server";
import { requireAdmin } from "../auth";
import { isUuid, loadCategories } from "../data";
import {
  HEX_RE,
  PHOTO_MAX_BYTES,
  SLUG_RE,
  type ProductErrors,
  type ProductInput,
} from "../product-input";

type Result = { ok: true; id: string } | { ok: false; errors: ProductErrors };
type Simple = { ok: true } | { ok: false; error: string };

const lines = (s: string, max = 20) =>
  String(s ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, max);

const wholeNumber = (s: string) => (/^\d+$/.test(String(s ?? "").trim()) ? Number(String(s).trim()) : NaN);

// Shop pages and admin lists both need to show the change straight away
function refresh() {
  updateTag(CATALOG_TAG);
  revalidatePath("/admin", "layout");
}

export async function saveProduct(input: ProductInput): Promise<Result> {
  await requireAdmin();
  const e: ProductErrors = {};

  const name = String(input.name ?? "").trim();
  if (!name) e.name = "Enter a name";
  else if (name.length > 120) e.name = "Keep the name under 120 characters";

  const slug = String(input.slug ?? "").trim();
  if (!SLUG_RE.test(slug) || slug.length > 80)
    e.slug = "Use lowercase letters, numbers and dashes only, e.g. oversized-fleece-hoodie";

  const description = String(input.description ?? "").trim().slice(0, 2000);

  const categories = await loadCategories();
  const category = categories.find((c) => c.slug === input.category);
  if (!category) e.category = "Choose a category";
  else if (!category.subcategories.some((s) => s.slug === input.type)) e.type = "Choose a type from this category";

  if (!(GENDERS as readonly string[]).includes(input.gender)) e.gender = "Choose who it's for";
  if (!(FITS as readonly string[]).includes(input.fit)) e.fit = "Choose a fit";

  const price = wholeNumber(input.price);
  if (!(price >= 1 && price <= 10_000_000)) e.price = "Enter the price in whole rupees, e.g. 4990";
  let salePrice: number | null = null;
  if (String(input.salePrice ?? "").trim()) {
    salePrice = wholeNumber(input.salePrice);
    if (!(salePrice >= 1)) e.salePrice = "Enter the sale price in whole rupees, or leave it empty";
    else if (salePrice >= price) e.salePrice = "The sale price must be lower than the price";
  }

  const system = SIZE_SYSTEMS[input.sizeSystem as SizeSystemKey];
  if (!system) e.sizeSystem = "Choose a size system";

  const colours = Array.isArray(input.colours) ? input.colours : [];
  const names = colours.map((c) => String(c?.name ?? "").trim());
  if (colours.length === 0) e.colours = "Add at least one colour";
  else if (colours.length > 12) e.colours = "Up to 12 colours";
  else if (names.some((n) => !n || n.length > 40)) e.colours = "Every colour needs a name (up to 40 characters)";
  else if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) e.colours = "Colour names must be different";
  else if (colours.some((c) => !HEX_RE.test(String(c?.hex ?? "")))) e.colours = "Pick a swatch colour for every colour";

  const variants = Array.isArray(input.variants) ? input.variants : [];
  if (system && !e.colours) {
    for (const v of variants) {
      const ok =
        names.includes(v?.colour) &&
        system.sizes.includes(v?.size) &&
        Number.isInteger(v?.stock) && v.stock >= 0 && v.stock <= 100_000 &&
        (v.original === undefined || (Number.isInteger(v.original) && v.original >= 0));
      if (!ok) {
        e.variants = "Stock must be a whole number (0 or more) in every box";
        break;
      }
    }
  }

  const known = new Set(collections.map((c) => c.slug));
  const chosenCollections = (Array.isArray(input.collections) ? input.collections : []).filter((c) => known.has(c));

  const look = String(input.completeTheLook ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (look.some((s) => !SLUG_RE.test(s))) e.completeTheLook = "Use product URL names separated by commas";

  let bestSellerRank: number | null = null;
  if (String(input.bestSellerRank ?? "").trim()) {
    bestSellerRank = wholeNumber(input.bestSellerRank);
    if (!(bestSellerRank >= 1)) e.bestSellerRank = "Use 1 for the top seller, 2 for the next, and so on";
  }

  if (input.id && !isUuid(input.id)) e.form = "This product no longer exists";
  if (Object.keys(e).length) return { ok: false, errors: e };

  const { data, error } = await supabase().rpc("admin_save_product", {
    p: {
      id: input.id ?? null,
      slug,
      name,
      description,
      category: input.category,
      type: input.type,
      gender: input.gender,
      fit: input.fit,
      price,
      salePrice,
      sizeSystem: input.sizeSystem,
      colours: colours.map((c, i) => ({
        name: names[i],
        hex: c.hex.toUpperCase(),
        previousName: c.previousName ?? null,
      })),
      variants: variants.map((v) => ({
        colour: v.colour,
        previousColour: v.previousColour ?? null,
        size: v.size,
        stock: v.stock,
        original: v.original ?? null,
      })),
      details: lines(input.details),
      fabric: String(input.fabric ?? "").trim().slice(0, 300),
      care: lines(input.care),
      collections: chosenCollections,
      completeTheLook: look.slice(0, 8),
      isNew: Boolean(input.isNew),
      published: Boolean(input.published),
      bestSellerRank,
    },
  });

  if (error) {
    if (error.code === "23505") return { ok: false, errors: { slug: "Another product already uses this URL name" } };
    if (error.message === "PRODUCT_NOT_FOUND") return { ok: false, errors: { form: "This product no longer exists" } };
    console.error("saveProduct failed", error);
    return { ok: false, errors: { form: "Couldn't save. Please try again." } };
  }

  const result = data as { id: string; removedPaths: string[] };
  if (result.removedPaths.length) await supabase().storage.from(PRODUCT_BUCKET).remove(result.removedPaths);
  refresh();
  return { ok: true, id: result.id };
}

export async function deleteProduct(id: string): Promise<Simple> {
  await requireAdmin();
  if (!isUuid(id)) return { ok: false, error: "Product not found" };
  const db = supabase();
  const { data: images } = await db.from("product_images").select("storage_path").eq("product_id", id);
  const { error } = await db.from("products").delete().eq("id", id);
  if (error) {
    console.error("deleteProduct failed", error);
    return { ok: false, error: "Couldn't delete. Please try again." };
  }
  const paths = (images ?? []).map((i) => i.storage_path).filter((p): p is string => Boolean(p));
  if (paths.length) await db.storage.from(PRODUCT_BUCKET).remove(paths);
  refresh();
  redirect("/admin/products");
}

// One photo per call (keeps each request small). Order: added at the end.
export async function uploadProductImage(productId: string, colour: string, form: FormData): Promise<Simple> {
  await requireAdmin();
  if (!isUuid(productId)) return { ok: false, error: "Save the product first" };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo" };
  if (file.size > PHOTO_MAX_BYTES) return { ok: false, error: `${file.name} is over 8 MB. Please use a smaller photo` };

  const data = Buffer.from(await file.arrayBuffer());
  const ext = sniffImage(data);
  if (!ext) return { ok: false, error: `${file.name} isn't a JPG, PNG or WebP image` };

  const db = supabase();
  const { data: product } = await db.from("products").select("name, colours").eq("id", productId).maybeSingle();
  if (!product) return { ok: false, error: "Product not found" };
  if (!(product.colours as { name: string }[]).some((c) => c.name === colour)) {
    return { ok: false, error: "Save the product with this colour first" };
  }

  const path = `${productId}/${randomUUID()}.${ext}`;
  const type = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  const up = await db.storage.from(PRODUCT_BUCKET).upload(path, data, {
    contentType: type,
    cacheControl: "31536000", // file names are unique, so browsers can keep them for a year
    upsert: false,
  });
  if (up.error) {
    console.error("upload failed", up.error);
    return { ok: false, error: "Upload failed. Please try again." };
  }
  const url = db.storage.from(PRODUCT_BUCKET).getPublicUrl(path).data.publicUrl;

  const { data: last } = await db
    .from("product_images")
    .select("sort_order")
    .eq("product_id", productId)
    .eq("colour", colour)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await db.from("product_images").insert({
    product_id: productId,
    colour,
    url,
    storage_path: path,
    alt: `${product.name} in ${colour}`,
    sort_order: (last?.sort_order ?? -1) + 1,
  });
  if (error) {
    await db.storage.from(PRODUCT_BUCKET).remove([path]);
    console.error("image insert failed", error);
    return { ok: false, error: "Upload failed. Please try again." };
  }
  refresh();
  return { ok: true };
}

export async function deleteProductImage(imageId: string): Promise<Simple> {
  await requireAdmin();
  if (!isUuid(imageId)) return { ok: false, error: "Photo not found" };
  const db = supabase();
  const { data, error } = await db.from("product_images").delete().eq("id", imageId).select("storage_path").maybeSingle();
  if (error) return { ok: false, error: "Couldn't delete the photo" };
  if (data?.storage_path) await db.storage.from(PRODUCT_BUCKET).remove([data.storage_path]);
  refresh();
  return { ok: true };
}

// Moves a photo one place earlier (-1) or later (+1) within its colour.
// The first photo is the main one; the second shows on hover.
export async function moveProductImage(imageId: string, direction: -1 | 1): Promise<Simple> {
  await requireAdmin();
  if (!isUuid(imageId)) return { ok: false, error: "Photo not found" };
  const db = supabase();
  const { data: img } = await db.from("product_images").select("product_id, colour").eq("id", imageId).maybeSingle();
  if (!img) return { ok: false, error: "Photo not found" };
  const { data: all } = await db
    .from("product_images")
    .select("id")
    .eq("product_id", img.product_id)
    .eq("colour", img.colour)
    .order("sort_order")
    .order("created_at");
  const ids = (all ?? []).map((r) => r.id as string);
  const i = ids.indexOf(imageId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const results = await Promise.all(
    ids.map((id, n) => db.from("product_images").update({ sort_order: n }).eq("id", id)),
  );
  if (results.some((r) => r.error)) return { ok: false, error: "Couldn't reorder. Please try again." };
  refresh();
  return { ok: true };
}
