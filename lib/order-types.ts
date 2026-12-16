// Order types shared by the checkout, thank-you page and admin panel.
// Matches the order_status enum in supabase/schema.sql.

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const isOrderStatus = (s: unknown): s is OrderStatus =>
  typeof s === "string" && (ORDER_STATUSES as readonly string[]).includes(s);

export interface OrderLine {
  slug: string;
  name: string;
  colour: string;
  size: string;
  quantity: number;
  unitPrice: number; // PKR, price actually charged
  lineTotal: number;
}

// "ah 261215 4827", "261215-4827" → "AH-261215-4827"; null if it can't be one
export function normalizeOrderNumber(raw: string): string | null {
  const digits = raw.toUpperCase().replace(/^\s*AH/, "").replace(/\D/g, "");
  return digits.length === 10 ? `AH-${digits.slice(0, 6)}-${digits.slice(6)}` : null;
}
