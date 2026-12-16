// SERVER ONLY. Reads for the admin panel. Unlike the shop (lib/catalog.ts),
// these are never cached and include drafts and inactive categories.

import "server-only";
import { PRODUCT_SELECT, loadCategoriesFromDb, type ProductRow } from "@/lib/catalog";
import { supabase } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/order-types";

export const loadCategories = loadCategoriesFromDb;

export async function listProducts(): Promise<ProductRow[]> {
  const rows: ProductRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase()
      .from("products")
      .select(PRODUCT_SELECT)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as ProductRow[]));
    if (data.length < 1000) break;
  }
  return rows;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

export async function getProductRow(id: string): Promise<ProductRow | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await supabase().from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as ProductRow | null;
}


// ---------- orders ----------

export interface OrderRow {
  id: string;
  order_number: string;
  status: OrderStatus;
  customer_name: string;
  mobile: string;
  email: string;
  city: string;
  address: string;
  landmark: string;
  payment_method: "cod" | "transfer";
  transfer_via: string | null;
  screenshot_path: string | null;
  subtotal: number;
  shipping: number;
  total: number;
  created_at: string;
  updated_at: string;
  confirmed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  courier: string;
  tracking_number: string;
}

export interface OrderItemRow {
  id: number;
  product_id: string | null;
  product_slug: string;
  product_name: string;
  colour: string;
  size: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export const ORDERS_PER_PAGE = 50;

export async function listOrders({ status, q, page }: { status?: OrderStatus; q?: string; page: number }) {
  let query = supabase()
    .from("orders")
    .select("*, order_items(quantity)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ORDERS_PER_PAGE, page * ORDERS_PER_PAGE - 1);
  if (status) query = query.eq("status", status);
  const term = q?.trim().replace(/[^a-zA-Z0-9 -]/g, "");
  if (term) {
    const digits = term.replace(/\D/g, "");
    const parts = [`order_number.ilike.%${term}%`, `customer_name.ilike.%${term}%`];
    if (digits.length >= 4) parts.push(`mobile.ilike.%${digits.slice(-7)}%`);
    query = query.or(parts.join(","));
  }
  const { data, count, error } = await query;
  if (error) throw error;
  return {
    orders: data as (OrderRow & { order_items: { quantity: number }[] })[],
    total: count ?? 0,
  };
}

export async function getOrder(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await supabase()
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as (OrderRow & { order_items: OrderItemRow[] }) | null;
}

export async function statusCounts(): Promise<Record<OrderStatus, number>> {
  const statuses: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
  const results = await Promise.all(
    statuses.map((s) => supabase().from("orders").select("id", { count: "exact", head: true }).eq("status", s)),
  );
  return Object.fromEntries(
    statuses.map((s, i) => {
      if (results[i].error) throw results[i].error;
      return [s, results[i].count ?? 0];
    }),
  ) as Record<OrderStatus, number>;
}
