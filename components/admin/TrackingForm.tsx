"use client";

import { useState, useTransition } from "react";
import { setOrderTracking } from "@/lib/admin/actions/orders";
import { btnOutline, inputBase, label } from "./ui";

export default function TrackingForm({
  orderId,
  courier,
  trackingNumber,
}: {
  orderId: string;
  courier: string;
  trackingNumber: string;
}) {
  const [c, setC] = useState(courier);
  const [t, setT] = useState(trackingNumber);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const changed = c !== courier || t !== trackingNumber;

  return (
    <form
      className="mt-3 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        start(async () => {
          const res = await setOrderTracking(orderId, c, t);
          setMsg(res.ok ? "✓ Saved. The customer sees it on Track Order." : `⚠ ${res.error}`);
        });
      }}
    >
      <label className="block">
        <span className={label}>Courier</span>
        <input className={`${inputBase} mt-1 w-full`} value={c} maxLength={60} placeholder="e.g. TCS, Leopards, M&P" onChange={(e) => setC(e.target.value)} />
      </label>
      <label className="block">
        <span className={label}>Tracking number</span>
        <input className={`${inputBase} mt-1 w-full`} value={t} maxLength={80} onChange={(e) => setT(e.target.value)} />
      </label>
      <div className="flex items-center gap-3">
        <button className={btnOutline} disabled={pending || !changed}>
          {pending ? "Saving…" : "Save"}
        </button>
        {msg && <p role="status" className="text-xs">{msg}</p>}
      </div>
    </form>
  );
}
