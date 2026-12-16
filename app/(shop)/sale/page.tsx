import type { Metadata } from "next";
import { describe, promiseLine } from "@/lib/seo";
import { getSale } from "@/lib/catalog";
import ProductListing from "@/components/ProductListing";

export const metadata: Metadata = {
  title: "Sale",
  description: describe("Selected AH Originals pieces at reduced prices, while stocks last.", promiseLine()),
  alternates: { canonical: "/sale" },
};

export default async function SalePage() {
  return (
    <ProductListing
      title="Sale"
      description="Selected pieces at reduced prices, while stocks last."
      products={await getSale()}
      sale
    />
  );
}
