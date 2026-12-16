"use client";

import { currentPrice, primaryImage, stockFor } from "@/lib/product-utils";
import type { Product, ProductImageData } from "@/lib/types";
import { useCart, type CartItem } from "../CartContext";
import { useProducts } from "../useProducts";

export interface CartLine extends CartItem {
  product: Product;
  image?: ProductImageData;
  unitPrice: number;
  lineTotal: number;
  stock: number;
  problem?: string; // e.g. "Only 2 left": blocks checkout until fixed
}

// The cart joined with live product data: prices, images and stock problems.
// `loaded` is true once the saved cart AND its product data are ready.
export function useCartLines() {
  const cart = useCart();
  const products = useProducts(cart.items.map((i) => i.slug));
  const lines: CartLine[] = cart.items.flatMap((i) => {
    const product = products.get(i.slug);
    if (!product) return [];
    const stock = stockFor(product, i.colour, i.size);
    const unitPrice = currentPrice(product);
    return [
      {
        ...i,
        product,
        image: primaryImage(product, i.colour),
        unitPrice,
        lineTotal: unitPrice * i.quantity,
        stock,
        problem:
          stock === 0 ? "Now sold out. Please remove it" : i.quantity > stock ? `Only ${stock} left. Please reduce` : undefined,
      },
    ];
  });
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  const hasProblems = lines.some((l) => l.problem);
  return { ...cart, loaded: cart.loaded && products.ready, lines, subtotal, hasProblems };
}
