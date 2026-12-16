"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

// One line in the bag = one product in one colour and one size.
export interface CartItem {
  slug: string;
  colour: string;
  size: string;
  quantity: number;
}

type Key = Pick<CartItem, "slug" | "colour" | "size">;

interface CartValue {
  items: CartItem[];
  count: number;
  add: (item: Key, maxQuantity: number, opts?: { openDrawer?: boolean }) => boolean; // false if stock limit reached
  remove: (item: Key) => void;
  setQuantity: (item: Key, quantity: number) => void;
  clear: () => void;
  loaded: boolean; // true once the saved cart has been read from the browser
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartValue | null>(null);
const STORAGE_KEY = "ah-cart-v2";

const same = (a: Key, b: Key) =>
  a.slug === b.slug && a.colour === b.colour && a.size === b.size;

function isCartItem(x: unknown): x is CartItem {
  const i = x as CartItem;
  return (
    typeof i?.slug === "string" &&
    typeof i.colour === "string" &&
    typeof i.size === "string" &&
    Number.isInteger(i.quantity) &&
    i.quantity > 0
  );
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setItems(saved.filter(isCartItem));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, loaded]);

  const [drawerOpen, setDrawerOpen] = useState(false);

  const add = (key: Key, maxQuantity: number, opts?: { openDrawer?: boolean }) => {
    const existing = items.find((i) => same(i, key));
    const current = existing?.quantity ?? 0;
    if (current >= maxQuantity) return false;
    setItems((prev) =>
      existing
        ? prev.map((i) => (same(i, key) ? { ...i, quantity: i.quantity + 1 } : i))
        : [...prev, { ...key, quantity: 1 }],
    );
    if (opts?.openDrawer !== false) setDrawerOpen(true);
    return true;
  };

  const remove = (key: Key) => setItems((prev) => prev.filter((i) => !same(i, key)));

  const setQuantity = (key: Key, quantity: number) =>
    quantity < 1
      ? remove(key)
      : setItems((prev) => prev.map((i) => (same(i, key) ? { ...i, quantity } : i)));

  const clear = useCallback(() => setItems([]), []);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const count = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items, count, add, remove, setQuantity, clear, loaded,
        drawerOpen, openDrawer, closeDrawer,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
