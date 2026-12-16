// Size systems. Each product points at one of these by key.
// To add a new system (e.g. "ring"), add it here — no other code changes needed.

export type SizeSystemKey = "adult" | "kids" | "shoes" | "one-size";

export interface SizeSystem {
  key: SizeSystemKey;
  name: string; // shown in the admin panel
  label: string; // shown to customers above the size buttons
  sizes: string[];
}

const eu = Array.from({ length: 46 - 24 + 1 }, (_, i) => `EU ${24 + i}`);

export const SIZE_SYSTEMS: Record<SizeSystemKey, SizeSystem> = {
  adult: {
    key: "adult",
    name: "Adult (XS–XXL)",
    label: "Size",
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
  },
  kids: {
    key: "kids",
    name: "Kids, by age",
    label: "Age",
    sizes: ["2-3Y", "3-4Y", "5-6Y", "7-8Y", "9-10Y", "11-12Y", "13-14Y"],
  },
  shoes: {
    key: "shoes",
    name: "Shoes (EU 24–46)",
    label: "Shoe size",
    sizes: eu,
  },
  "one-size": {
    key: "one-size",
    name: "One size",
    label: "Size",
    sizes: ["One Size"],
  },
};

export function getSizeSystem(key: SizeSystemKey): SizeSystem {
  return SIZE_SYSTEMS[key];
}
