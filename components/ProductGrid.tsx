import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";

// 2 per row on mobile, 3 on tablet, 4 on desktop.
export default function ProductGrid({
  products,
  colourFor,
}: {
  products: Product[];
  colourFor?: (p: Product) => string | undefined;
}) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
      {products.map((p, i) => {
        const colour = colourFor?.(p);
        return (
          <ProductCard
            key={`${p.slug}-${colour ?? ""}`}
            product={p}
            initialColour={colour}
            priority={i < 4}
          />
        );
      })}
    </div>
  );
}
