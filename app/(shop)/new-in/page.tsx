import type { Metadata } from "next";
import { describe, promiseLine } from "@/lib/seo";
import { getNewIn } from "@/lib/catalog";
import ProductListing from "@/components/ProductListing";

export const metadata: Metadata = {
  title: "New In",
  description: describe("The latest arrivals at AH Originals for men, women and kids.", promiseLine()),
  alternates: { canonical: "/new-in" },
};

export default async function NewInPage() {
  return (
    <ProductListing
      title="New In"
      description="The latest arrivals across the store."
      products={await getNewIn()}
    />
  );
}
