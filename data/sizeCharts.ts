// Size charts shown in the product page's Size Guide popup and on /pages/size-guide.
// SAMPLE MEASUREMENTS: replace with AH Originals' own measured values before launch.
// Body measurements in cm; the popup converts to inches.

import type { Gender } from "@/lib/types";
import type { SizeSystemKey } from "@/lib/sizes";

export interface SizeChart {
  key: "men" | "women" | "kids" | "shoes";
  title: string;
  sizeLabel: string; // first column heading
  columns: string[]; // measurement names, all in cm
  rows: { size: string; cm: number[] }[];
  howToMeasure: { name: string; text: string }[];
  note?: string;
}

const adultMeasure = [
  { name: "Chest / Bust", text: "Measure around the fullest part, keeping the tape level under your arms." },
  { name: "Waist", text: "Measure around your natural waistline, the narrowest part of your torso." },
  { name: "Hip", text: "Stand with feet together and measure around the fullest part of your hips." },
];

// EU shoe size -> foot length (cm), standard Paris-point approximation
const shoeRows = Array.from({ length: 46 - 24 + 1 }, (_, i) => {
  const eu = 24 + i;
  return { size: `EU ${eu}`, cm: [Math.round((eu / 1.5 - 1.5) * 10) / 10] };
});

export const sizeCharts: SizeChart[] = [
  {
    key: "men",
    title: "Men's sizes",
    sizeLabel: "Size",
    columns: ["Chest", "Waist", "Hip"],
    rows: [
      { size: "XS", cm: [88, 74, 90] },
      { size: "S", cm: [94, 80, 96] },
      { size: "M", cm: [100, 86, 102] },
      { size: "L", cm: [106, 92, 108] },
      { size: "XL", cm: [112, 98, 114] },
      { size: "XXL", cm: [118, 104, 120] },
    ],
    howToMeasure: adultMeasure,
    note: "Between sizes? Size up for a relaxed fit, or down for a closer fit.",
  },
  {
    key: "women",
    title: "Women's sizes",
    sizeLabel: "Size",
    columns: ["Bust", "Waist", "Hip"],
    rows: [
      { size: "XS", cm: [80, 62, 88] },
      { size: "S", cm: [85, 67, 93] },
      { size: "M", cm: [90, 72, 98] },
      { size: "L", cm: [96, 78, 104] },
      { size: "XL", cm: [102, 84, 110] },
      { size: "XXL", cm: [108, 90, 116] },
    ],
    howToMeasure: adultMeasure,
    note: "Between sizes? Size up for a relaxed fit, or down for a closer fit.",
  },
  {
    key: "kids",
    title: "Kids' sizes (by age)",
    sizeLabel: "Age",
    columns: ["Height", "Chest", "Waist"],
    rows: [
      { size: "2-3Y", cm: [95, 53, 51] },
      { size: "3-4Y", cm: [101, 55, 52] },
      { size: "5-6Y", cm: [116, 59, 54] },
      { size: "7-8Y", cm: [128, 64, 57] },
      { size: "9-10Y", cm: [140, 69, 60] },
      { size: "11-12Y", cm: [152, 74, 63] },
      { size: "13-14Y", cm: [164, 80, 66] },
    ],
    howToMeasure: [
      { name: "Height", text: "Stand straight against a wall without shoes and measure from the floor to the top of the head." },
      { name: "Chest", text: "Measure around the fullest part of the chest, under the arms." },
      { name: "Waist", text: "Measure around the natural waistline." },
    ],
    note: "Choose by height first. Age is only a guide, as children grow at different rates.",
  },
  {
    key: "shoes",
    title: "Shoe sizes",
    sizeLabel: "EU size",
    columns: ["Foot length"],
    rows: shoeRows,
    howToMeasure: [
      { name: "Foot length", text: "Stand on paper with your heel against a wall, mark the tip of your longest toe and measure heel to mark." },
    ],
    note: "Measure both feet in the evening and use the longer one.",
  },
];

// The chart that fits a product: by size system, then gender for adults.
export function chartFor(sizeSystem: SizeSystemKey, gender: Gender): SizeChart | undefined {
  const key =
    sizeSystem === "kids" ? "kids"
    : sizeSystem === "shoes" ? "shoes"
    : sizeSystem === "adult" ? (gender === "women" ? "women" : "men")
    : undefined;
  return sizeCharts.find((c) => c.key === key);
}
