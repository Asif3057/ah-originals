"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setOrderStatus } from "@/lib/admin/actions/orders";
import { ORDER_STATUSES, STATUS_LABELS, type OrderStatus } from "@/lib/order-types";

export default function StatusSelect({
  orderId,
  orderNumber,
  status,
  compact = false,
}: {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  compact?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function change(next: OrderStatus) {
    if (next === value) return;
    if (next === "cancelled" && !window.confirm(`Cancel order ${orderNumber}? Its items go back into stock.`)) return;
    if (value === "cancelled" && !window.confirm(`Reopen order ${orderNumber}? Its items are taken out of stock again.`)) return;
    const previous = value;
    setValue(next);
    setError(null);
    start(async () => {
      const res = await setOrderStatus(orderId, next);
      if (!res.ok) {
        setValue(previous);
        setError(res.error);
      }
      router.refresh();
    });
  }

  return (
    <div>
      <select
        value={value}
        disabled={pending}
        onChange={(e) => change(e.target.value as OrderStatus)}
        aria-label={`Status of order ${orderNumber}`}
        className={`border bg-white outline-none focus:border-ink disabled:opacity-50 ${
          compact ? "px-2 py-1 text-xs" : "px-3 py-2 text-sm"
        } ${value === "pending" ? "border-brown font-medium text-brown" : "border-black/20"} ${
          value === "cancelled" ? "text-black/50" : ""
        }`}
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="mt-1 max-w-xs text-xs font-medium">
          ⚠ {error}
        </p>
      )}
    </div>
  );
}
