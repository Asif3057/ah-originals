import { site } from "@/data/site";
import { amountToFreeDelivery } from "@/lib/checkout";
import { formatPKR } from "@/lib/format";

export default function FreeDeliveryBar({ subtotal }: { subtotal: number }) {
  const left = amountToFreeDelivery(subtotal);
  const pct = Math.min(100, (subtotal / site.freeDeliveryThreshold) * 100);
  return (
    <div>
      <p className="text-sm" aria-live="polite">
        {left > 0 ? (
          <>
            You&apos;re <strong className="font-semibold">{formatPKR(left)}</strong> away from free delivery
          </>
        ) : (
          <>You&apos;ve unlocked <strong className="font-semibold">free delivery</strong></>
        )}
      </p>
      <div
        className="mt-2 h-1 w-full bg-black/10"
        role="progressbar"
        aria-label="Progress to free delivery"
        aria-valuemin={0}
        aria-valuemax={site.freeDeliveryThreshold}
        aria-valuenow={Math.min(subtotal, site.freeDeliveryThreshold)}
      >
        <div className={`h-full transition-all duration-500 ${left > 0 ? "bg-brown" : "bg-ink"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
