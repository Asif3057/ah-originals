import type { Metadata } from "next";
import TrackOrderForm from "@/components/TrackOrderForm";

export const metadata: Metadata = {
  title: "Track Order",
  description: "Check the status of your AH Originals order with your order number and mobile number.",
  alternates: { canonical: "/track-order" },
};

type Props = { searchParams: Promise<{ order?: string }> };

export default async function TrackOrderPage({ searchParams }: Props) {
  const { order = "" } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl px-5 py-12 md:py-20">
      <h1 className="text-3xl font-semibold md:text-4xl">Track your order</h1>
      <p className="mt-3 text-sm text-black/60">
        Enter your order number (it starts with AH- and is in your confirmation email) and the mobile number you
        ordered with.
      </p>
      <TrackOrderForm initialOrderNumber={order.slice(0, 20)} />
    </div>
  );
}
