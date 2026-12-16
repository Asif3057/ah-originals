import Link from "next/link";
import ShopShell from "@/components/ShopShell";

export default function NotFound() {
  return (
    <ShopShell>
    <div className="mx-auto max-w-xl px-5 py-32 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-4 text-sm text-black/60">
        This page doesn&apos;t exist, or the collection isn&apos;t available yet.
      </p>
      <Link
        href="/"
        className="mt-10 inline-block bg-ink px-8 py-4 font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase hover:bg-brown"
      >
        Back to home
      </Link>
    </div>
    </ShopShell>
  );
}
