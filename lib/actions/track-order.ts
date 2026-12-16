"use server";

// Order lookup for the Track Order page. Needs BOTH the order number and the
// mobile number used at checkout, gives the same answer for "no such order"
// and "wrong number", and slows down repeated failed attempts, so order
// numbers can't be used to look up other people's orders. The result leaves
// out the name, address and phone.

import { normalizeMobile } from "@/lib/checkout";
import { normalizeOrderNumber, type OrderLine, type OrderStatus } from "@/lib/order-types";
import { clientAddress, createLimiter } from "@/lib/rate-limit";
import { supabase, supabaseConfigured } from "@/lib/supabase/server";

export interface TrackedOrder {
  orderNumber: string;
  status: OrderStatus;
  placedAt: string;
  confirmedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  courier: string;
  trackingNumber: string;
  city: string;
  payment: "cod" | "transfer";
  lines: OrderLine[];
  subtotal: number;
  shipping: number;
  total: number;
}

export type TrackState =
  | { status: "idle" }
  | { status: "found"; order: TrackedOrder }
  | { status: "error"; message: string; fields?: { orderNumber?: string; mobile?: string } };

const failures = createLimiter(10, 15 * 60 * 1000);

export async function trackOrder(_prev: TrackState, form: FormData): Promise<TrackState> {
  const orderNumber = normalizeOrderNumber(String(form.get("orderNumber") ?? ""));
  const mobile = normalizeMobile(String(form.get("mobile") ?? ""));
  const fields: { orderNumber?: string; mobile?: string } = {};
  if (!orderNumber) fields.orderNumber = "Enter your order number, e.g. AH-261215-4827";
  if (!mobile) fields.mobile = "Enter the mobile number you ordered with, e.g. 0300 1234567";
  if (!orderNumber || !mobile) return { status: "error", message: "Please check the highlighted fields.", fields };

  if (!supabaseConfigured()) {
    return { status: "error", message: "Order tracking isn't available right now. Please contact us on WhatsApp." };
  }

  const ip = await clientAddress();
  if (failures.blocked(ip)) {
    return { status: "error", message: "Too many attempts. Please wait 15 minutes, or contact us on WhatsApp." };
  }

  const { data, error } = await supabase()
    .from("orders")
    .select(
      "order_number, status, created_at, confirmed_at, shipped_at, delivered_at, cancelled_at, courier, tracking_number, city, payment_method, subtotal, shipping, total, order_items(product_slug, product_name, colour, size, quantity, unit_price, line_total)",
    )
    .eq("order_number", orderNumber)
    .eq("mobile", mobile)
    .maybeSingle();

  if (error) {
    console.error("trackOrder failed", error);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  if (!data) {
    failures.hit(ip);
    return {
      status: "error",
      message: "We couldn't find an order with that number and mobile number. Please check both and try again.",
    };
  }
  failures.clear(ip);

  return {
    status: "found",
    order: {
      orderNumber: data.order_number,
      status: data.status,
      placedAt: data.created_at,
      confirmedAt: data.confirmed_at,
      shippedAt: data.shipped_at,
      deliveredAt: data.delivered_at,
      cancelledAt: data.cancelled_at,
      courier: data.courier,
      trackingNumber: data.tracking_number,
      city: data.city,
      payment: data.payment_method,
      subtotal: data.subtotal,
      shipping: data.shipping,
      total: data.total,
      lines: data.order_items.map((i) => ({
        slug: i.product_slug,
        name: i.product_name,
        colour: i.colour,
        size: i.size,
        quantity: i.quantity,
        unitPrice: i.unit_price,
        lineTotal: i.line_total,
      })),
    },
  };
}
