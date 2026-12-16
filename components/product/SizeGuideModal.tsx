"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { SizeChart } from "@/data/sizeCharts";
import SizeChartTable from "./SizeChartTable";
import { CloseIcon } from "../icons";

// Bottom sheet on mobile, centred dialog on desktop.
export default function SizeGuideModal({
  chart,
  open,
  onClose,
  highlight,
}: {
  chart: SizeChart;
  open: boolean;
  onClose: () => void;
  highlight?: string | null;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        className="relative max-h-[90vh] w-full overflow-y-auto bg-white p-5 md:max-w-xl md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-heading text-[11px] font-semibold tracking-[0.2em] text-black/50 uppercase">Size guide</p>
            <h2 id="size-guide-title" className="mt-1 text-xl font-semibold">{chart.title}</h2>
          </div>
          <button ref={closeRef} onClick={onClose} aria-label="Close size guide" className="-mt-1 -mr-2 p-2">
            <CloseIcon />
          </button>
        </div>
        <div className="mt-6">
          <SizeChartTable chart={chart} highlight={highlight} />
        </div>
        <p className="mt-6 text-xs text-black/50">
          Still unsure? <Link href="/pages/size-guide" className="underline">See all size charts</Link> or ask us on WhatsApp.
        </p>
      </div>
    </div>
  );
}
