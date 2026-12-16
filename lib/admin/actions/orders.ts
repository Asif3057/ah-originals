"use server";

import { revalidatePath, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { isOrderStatus, type OrderStatus } from "@/lib/order-types";
import { supabase } from "@/lib/supabase/server";
import { requireAdmin } from "../auth";
import { isUuid } from "../data";

// Cancelling returns the items to stock; un-cancelling takes them again
// (see set_order_status in supabase/schema.sql).
export async function setOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  if (!isUuid(orderId) || !isOrderStatus(status)) return { ok: false, error: "Invalid request" };

  const { error } = await supabase().rpc("set_order_status", { p_order_id: orderId, p_status: status });
  if (error) {
    if (error.message === "STOCK_ERRORS") {
      return { ok: false, error: `Not enough stock to reopen this order: ${(error.details ?? "").split("\n").join("; ")}` };
    }
    if (error.message === "ORDER_NOT_FOUND") return { ok: false, error: "Order not found" };
    console.error("setOrderStatus failed", error);
    return { ok: false, error: "Couldn't change the status. Please try again." };
  }
  updateTag(CATALOG_TAG); // stock may have changed
  revalidatePath("/admin", "layout");
  return { ok: true };
}

// Courier and tracking number, shown to the customer on the Track Order page
export async function setOrderTracking(
  orderId: string,
  courier: string,
  trackingNumber: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  if (!isUuid(orderId)) return { ok: false, error: "Invalid request" };
  const { error } = await supabase()
    .from("orders")
    .update({
      courier: String(courier ?? "").trim().slice(0, 60),
      tracking_number: String(trackingNumber ?? "").trim().slice(0, 80),
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);
  if (error) {
    console.error("setOrderTracking failed", error);
    return { ok: false, error: "Couldn't save. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
