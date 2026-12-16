import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";

// A row of product cards: swipeable on mobile, 4 columns on desktop.
export default function ProductRow({ products }: { products: Product[] }) {
  return (
    <div className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
      {products.map((p) => (
        <div key={p.slug} className="w-[44%] shrink-0 snap-start md:w-auto">
          <ProductCard product={p} />
        </div>
      ))}
    </div>
  );
}
