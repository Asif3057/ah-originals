// Store-wide settings. Fill in the contact details below.

export const site = {
  name: "AH Originals",

  // Rotating messages in the bar at the top of every page.
  announcements: [
    "Free delivery on orders above Rs. 3,000",
    "Cash on Delivery all over Pakistan",
    "Easy 7-day exchange",
  ],

  freeDeliveryThreshold: 3000, // PKR
  exchangeDays: 7,
  deliveryTime: "3-5 working days",

  // WhatsApp number in international format, digits only, e.g. "923XXXXXXXXX".
  // While empty, WhatsApp links go to the Contact page instead.
  whatsapp: "",
  whatsappMessage: "Hi AH Originals, I have a question about an order.",

  // Customer service email, e.g. "hello@ahoriginals.pk". Hidden while empty.
  email: "",

  // Business details, used on the Contact, Privacy and Terms pages.
  // While a value is empty, those pages show a highlighted "fill in" marker
  // and stay hidden from search engines.
  business: {
    legalName: "", // registered business or owner name, e.g. "AH Originals (Pvt) Ltd"
    address: "", // business address, e.g. "Shop 12, Main Boulevard, Lahore"
    hours: "", // customer service hours, e.g. "Monday to Saturday, 11am to 7pm"
  },

  // Full profile URLs. Icons still show while empty but link nowhere.
  social: {
    instagram: "",
    facebook: "",
    tiktok: "",
    youtube: "",
  },
};

// Opens off-site links (WhatsApp, social) in a new tab.
// Accounts for "Bank / JazzCash / Easypaisa transfer" at checkout.
// Fill these in: the checkout shows a notice while they are empty.
export const paymentAccounts = {
  bank: { bankName: "", accountTitle: "", accountNumber: "", iban: "" },
  jazzcash: { accountTitle: "", number: "" },
  easypaisa: { accountTitle: "", number: "" },
};

export function externalProps(href: string) {
  return href.startsWith("http")
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};
}

export function whatsappHref(): string {
  if (!site.whatsapp) return "/pages/contact";
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappMessage)}`;
}
