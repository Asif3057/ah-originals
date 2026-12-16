import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Account", robots: { index: false, follow: true } };

// Placeholder until customer accounts are set up.
export default function AccountPage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-20 text-center md:py-28">
      <h1 className="text-3xl font-semibold">Account</h1>
      <p className="mt-4 text-sm leading-relaxed text-black/60">
        Customer accounts are coming soon. In the meantime you can check out as
        a guest and track your order with your order number and mobile number.
      </p>
      <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/track-order"
          className="bg-ink px-8 py-4 font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase hover:bg-brown"
        >
          Track order
        </Link>
        <Link
          href="/wishlist"
          className="border border-ink px-8 py-4 font-heading text-xs font-semibold tracking-[0.25em] uppercase hover:bg-ink hover:text-white"
        >
          Wishlist
        </Link>
      </div>
    </div>
  );
}
