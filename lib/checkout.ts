// Checkout rules shared by the browser (instant feedback) and the server
// (the real check). Never trust the browser: the server re-runs all of this.

import { site } from "@/data/site";
import { OTHER_CITY, OTHER_CITY_ZONE, ZONE_RATES, cities, type ShippingZone } from "@/data/shipping";

export type PaymentMethod = "cod" | "transfer";
export type TransferVia = "bank" | "jazzcash" | "easypaisa";

export const TRANSFER_OPTIONS: { key: TransferVia; label: string }[] = [
  { key: "bank", label: "Bank transfer" },
  { key: "jazzcash", label: "JazzCash" },
  { key: "easypaisa", label: "Easypaisa" },
];

export const SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const SCREENSHOT_TYPES = ["image/jpeg", "image/png", "image/webp"];

export interface CheckoutInput {
  name: string;
  mobile: string;
  email: string;
  city: string;
  otherCity: string;
  address: string;
  landmark: string;
  payment: PaymentMethod;
  transferVia: TransferVia | "";
}

export const emptyCheckout = (): CheckoutInput => ({
  name: "", mobile: "", email: "", city: "", otherCity: "",
  address: "", landmark: "", payment: "cod", transferVia: "",
});

// Accepts 03XX XXXXXXX, 3XXXXXXXXX, +92 3XX..., 0092 3XX...; returns 03XXXXXXXXX or null.
export function normalizeMobile(raw: string): string | null {
  const digits = raw.replace(/[\s-()]/g, "");
  const m = digits.match(/^(?:\+92|0092|92|0)?(3\d{9})$/);
  return m ? `0${m[1]}` : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type CheckoutErrors = Partial<Record<keyof CheckoutInput | "screenshot", string>>;

export function validateCheckout(
  input: CheckoutInput,
  screenshot?: { size: number; type: string } | null,
): CheckoutErrors {
  const e: CheckoutErrors = {};
  const name = input.name.trim();
  if (name.length < 2) e.name = "Please enter your full name";
  else if (name.length > 80) e.name = "Name is too long";

  if (!normalizeMobile(input.mobile)) e.mobile = "Enter a Pakistani mobile number, e.g. 0300 1234567";

  if (!EMAIL.test(input.email.trim())) e.email = "Enter a valid email address";

  if (!input.city) e.city = "Please choose your city";
  else if (input.city === OTHER_CITY) {
    if (input.otherCity.trim().length < 2) e.otherCity = "Please type your city";
  } else if (!cities.some((c) => c.name === input.city)) e.city = "Please choose a city from the list";

  const address = input.address.trim();
  if (address.length < 10) e.address = "Please enter your full address (house, street, area)";
  else if (address.length > 300) e.address = "Address is too long";
  if (input.landmark.trim().length > 120) e.landmark = "Landmark is too long";

  if (input.payment !== "cod" && input.payment !== "transfer") e.payment = "Choose a payment method";
  if (input.payment === "transfer") {
    if (!TRANSFER_OPTIONS.some((o) => o.key === input.transferVia)) e.transferVia = "Choose how you paid";
    if (!screenshot) e.screenshot = "Please upload a screenshot of your payment";
    else if (!SCREENSHOT_TYPES.includes(screenshot.type)) e.screenshot = "Upload a JPG, PNG or WebP image";
    else if (screenshot.size > SCREENSHOT_MAX_BYTES) e.screenshot = "Screenshot must be under 5 MB";
  }
  return e;
}

export function zoneFor(city: string): ShippingZone | null {
  if (city === OTHER_CITY) return OTHER_CITY_ZONE;
  return cities.find((c) => c.name === city)?.zone ?? null;
}

// Delivery charge for a city and subtotal (PKR). null until a city is chosen.
export function shippingFor(city: string, subtotal: number): number | null {
  const zone = zoneFor(city);
  if (!zone) return null;
  return subtotal >= site.freeDeliveryThreshold ? 0 : ZONE_RATES[zone];
}

export const amountToFreeDelivery = (subtotal: number) =>
  Math.max(0, site.freeDeliveryThreshold - subtotal);
