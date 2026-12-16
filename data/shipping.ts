// Delivery charges by city. SAMPLE RATES: set your courier's real prices.
// Orders at or above site.freeDeliveryThreshold ship free everywhere.

export type ShippingZone = "major" | "standard" | "remote";

export const ZONE_RATES: Record<ShippingZone, number> = {
  major: 200, // PKR
  standard: 250,
  remote: 400,
};

export const ZONE_LABELS: Record<ShippingZone, string> = {
  major: "Major city",
  standard: "Standard delivery",
  remote: "Remote area",
};

const major = ["Karachi", "Lahore", "Islamabad", "Rawalpindi"];

const remote = [
  "Chitral", "Gilgit", "Gwadar", "Hunza", "Khuzdar", "Skardu", "Turbat", "Zhob",
];

const standard = [
  "Abbottabad", "Attock", "Bahawalnagar", "Bahawalpur", "Burewala", "Chakwal", "Charsadda",
  "Chiniot", "Daska", "Dera Ghazi Khan", "Dera Ismail Khan", "Faisalabad", "Gojra", "Gujranwala",
  "Gujrat", "Hafizabad", "Haripur", "Hub", "Hyderabad", "Jacobabad", "Jhang", "Jhelum", "Kamoke",
  "Kasur", "Khairpur", "Khanewal", "Khanpur", "Kharian", "Kohat", "Kotri", "Larkana",
  "Mandi Bahauddin", "Mansehra", "Mardan", "Mianwali", "Mingora", "Mirpur (AJK)", "Mirpur Khas",
  "Multan", "Muridke", "Muzaffarabad", "Muzaffargarh", "Nawabshah", "Nowshera", "Okara",
  "Pakpattan", "Peshawar", "Quetta", "Rahim Yar Khan", "Sadiqabad", "Sahiwal", "Sargodha",
  "Sheikhupura", "Shikarpur", "Sialkot", "Sukkur", "Swabi", "Vehari", "Wah Cantt",
];

export const OTHER_CITY = "Other";

// Major cities first, then everything else A to Z, then "Other".
export const cities: { name: string; zone: ShippingZone }[] = [
  ...major.map((name) => ({ name, zone: "major" as const })),
  ...[...standard.map((name) => ({ name, zone: "standard" as const })), ...remote.map((name) => ({ name, zone: "remote" as const }))]
    .sort((a, b) => a.name.localeCompare(b.name)),
];

// Unlisted cities are charged the standard rate.
export const OTHER_CITY_ZONE: ShippingZone = "standard";
