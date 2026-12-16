import { site } from "@/data/site";
import { formatPKR } from "@/lib/format";

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: "h-8 w-8",
  "aria-hidden": true,
};

const icons = {
  cash: (
    <svg {...base}>
      <rect x="2.5" y="6" width="19" height="12" rx="1.5" />
      <circle cx="12" cy="12" r="2.8" />
      <path d="M6 9.5v5M18 9.5v5" />
    </svg>
  ),
  truck: (
    <svg {...base}>
      <path d="M2.5 6.5h11v9h-11z" />
      <path d="M13.5 9.5h4l3 3v3h-7" />
      <circle cx="6.5" cy="17" r="1.7" />
      <circle cx="17" cy="17" r="1.7" />
    </svg>
  ),
  exchange: (
    <svg {...base}>
      <path d="M4 9h13l-3-3" />
      <path d="M20 15H7l3 3" />
    </svg>
  ),
  lock: (
    <svg {...base}>
      <rect x="5" y="10.5" width="14" height="10" rx="1.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
      <path d="M12 14.5v2.5" />
    </svg>
  ),
};

export default function TrustStrip() {
  const items = [
    { icon: icons.cash, title: "Cash on Delivery", text: "All over Pakistan" },
    {
      icon: icons.truck,
      title: "Free delivery",
      text: `On orders above ${formatPKR(site.freeDeliveryThreshold)}`,
    },
    {
      icon: icons.exchange,
      title: `${site.exchangeDays}-day exchange`,
      text: "Easy size and style swaps",
    },
    { icon: icons.lock, title: "Secure payment", text: "Your details stay protected" },
  ];

  return (
    <section aria-label="Why shop with us" className="border-y border-black/10">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-5 py-12 md:grid-cols-4 md:px-8 md:py-14">
        {items.map((i) => (
          <li key={i.title} className="flex flex-col items-center px-2 text-center">
            <span className="text-brown">{i.icon}</span>
            <p className="mt-4 font-heading text-xs font-semibold tracking-[0.2em] uppercase">
              {i.title}
            </p>
            <p className="mt-1.5 text-xs text-black/60">{i.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
