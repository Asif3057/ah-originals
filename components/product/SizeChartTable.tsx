"use client";

import { useState } from "react";
import type { SizeChart } from "@/data/sizeCharts";

// One size chart with a cm / inches toggle. `highlight` marks a size row
// (e.g. the size the shopper has selected).
export default function SizeChartTable({
  chart,
  highlight,
  showHowTo = true,
}: {
  chart: SizeChart;
  highlight?: string | null;
  showHowTo?: boolean;
}) {
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const fmt = (cm: number) => (unit === "cm" ? String(cm) : String(Math.round((cm / 2.54) * 2) / 2));

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-black/60">Body measurements in {unit === "cm" ? "centimetres" : "inches"}</p>
        <div className="flex bg-sand p-0.5 text-xs" role="group" aria-label="Units">
          {(["cm", "in"] as const).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              aria-pressed={unit === u}
              className={`px-3 py-1.5 ${unit === u ? "bg-ink text-white" : ""}`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 max-h-[50vh] overflow-auto border border-black/10">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-sand">
            <tr>
              {[chart.sizeLabel, ...chart.columns].map((h) => (
                <th key={h} scope="col" className="px-3 py-2.5 font-heading text-[10px] font-semibold tracking-[0.15em] uppercase">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((r) => (
              <tr
                key={r.size}
                className={`border-t border-black/5 ${r.size === highlight ? "bg-ink text-white" : ""}`}
              >
                <th scope="row" className="px-3 py-2.5 font-medium">{r.size}</th>
                {r.cm.map((v, k) => (
                  <td key={k} className="px-3 py-2.5 tabular-nums">{fmt(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {chart.note && <p className="mt-3 text-xs text-black/60">{chart.note}</p>}

      {showHowTo && (
        <div className="mt-6">
          <p className="font-heading text-[11px] font-semibold tracking-[0.2em] uppercase">How to measure</p>
          <dl className="mt-3 space-y-2 text-xs leading-relaxed text-black/70">
            {chart.howToMeasure.map((m) => (
              <div key={m.name}>
                <dt className="inline font-medium text-ink">{m.name}: </dt>
                <dd className="inline">{m.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
