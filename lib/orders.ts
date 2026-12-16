// SERVER ONLY. Places orders in Supabase.
//
// The browser sends only what was chosen (product, colour, size, quantity).
// Prices, stock and the order number come from the database function
// place_order (supabase/schema.sql), which checks and reduces stock in one
// transaction. Payment screenshots go to the PRIVATE payment-screenshots
// bucket and are only viewable through the admin panel.

import "server-only";
import { randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { site } from "@/data/site";
import { OTHER_CITY } from "@/data/shipping";
import { CATALOG_TAG } from "./catalog";
import { normalizeMobile, shippingFor, type CheckoutInput } from "./checkout";
import type { OrderLine } from "./order-types";
import { SCREENSHOT_BUCKET, supabase, supabaseConfigured } from "./supabase/server";

export interface PlacedOrder {
  id: string;
  orderNumber: string;
  lines: OrderLine[];
  subtotal: number;
  shipping: number;
  total: number;
}

export type PlaceOrderResult =
  | { ok: true; order: PlacedOrder }
  | { ok: false; cartErrors: string[] };

export class OrdersNotConfiguredError extends Error {}

const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

// Checks the file really is an image by its first bytes, not its claimed type.
export function sniffImage(buf: Buffer): keyof typeof MIME | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

// Basic shape check before the database sees it (it re-checks everything).
function cleanItems(raw: unknown): { items: { slug: string; colour: string; size: string; quantity: number }[]; error?: string } {
  if (!Array.isArray(raw) || raw.length === 0) return { items: [], error: "Your cart is empty" };
  if (raw.length > 50) return { items: [], error: "Too many items in one order" };
  const items = [];
  for (const i of raw) {
    const q = Number(i?.quantity);
    if (typeof i?.slug !== "string" || typeof i.colour !== "string" || typeof i.size !== "string" || !Number.isInteger(q) || q < 1 || q > 20) {
      return { items: [], error: "Something in your cart isn't valid. Please refresh the page" };
    }
    items.push({ slug: i.slug, colour: i.colour, size: i.size, quantity: q });
  }
  return { items };
}

export async function placeOrder(
  input: CheckoutInput,
  rawItems: unknown,
  screenshot: { data: Buffer; ext: keyof typeof MIME } | null,
): Promise<PlaceOrderResult> {
  if (!supabaseConfigured()) throw new OrdersNotConfiguredError("Supabase is not set up");

  const { items, error } = cleanItems(rawItems);
  if (error) return { ok: false, cartErrors: [error] };

  const db = supabase();
  const rate = shippingFor(input.city, 0); // the charge below the free-delivery threshold
  if (rate === null) return { ok: false, cartErrors: ["Please choose a delivery city"] };

  let screenshotPath: string | null = null;
  if (screenshot) {
    const d = new Date();
    screenshotPath = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}/${randomUUID()}.${screenshot.ext}`;
    const up = await db.storage
      .from(SCREENSHOT_BUCKET)
      .upload(screenshotPath, screenshot.data, { contentType: MIME[screenshot.ext], upsert: false });
    if (up.error) throw up.error;
  }

  const city = input.city === OTHER_CITY ? `${input.otherCity.trim()} (other)` : input.city;
  const { data, error: rpcError } = await db.rpc("place_order", {
    p_order: {
      name: input.name.trim(),
      mobile: normalizeMobile(input.mobile),
      email: input.email.trim().toLowerCase(),
      city,
      address: input.address.trim(),
      landmark: input.landmark.trim(),
      payment: input.payment,
      transferVia: input.payment === "transfer" ? input.transferVia : null,
      screenshotPath,
    },
    p_items: items,
    p_shipping_rate: rate,
    p_free_threshold: site.freeDeliveryThreshold,
  });

  if (rpcError) {
    // Nothing was saved, so don't keep the screenshot either
    if (screenshotPath) await db.storage.from(SCREENSHOT_BUCKET).remove([screenshotPath]);
    if (rpcError.message === "CART_ERRORS") {
      return { ok: false, cartErrors: (rpcError.details ?? "").split("\n").filter(Boolean) };
    }
    throw rpcError;
  }

  // Stock changed: refresh product pages in the background
  revalidateTag(CATALOG_TAG, "max");

  const r = data as PlacedOrder & { lines: (OrderLine & { productId: string })[] };
  return {
    ok: true,
    order: {
      id: r.id,
      orderNumber: r.orderNumber,
      subtotal: r.subtotal,
      shipping: r.shipping,
      total: r.total,
      lines: r.lines.map(({ slug, name, colour, size, quantity, unitPrice, lineTotal }) => ({
        slug, name, colour, size, quantity, unitPrice, lineTotal,
      })),
    },
  };
}
