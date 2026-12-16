// Formats a PKR amount as "Rs. 4,990"
export function formatPKR(amount: number): string {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}

// Dates are always shown in Pakistan time, e.g. "15 Dec 2026, 3:42 pm"
export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-PK", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric" }).format(
    new Date(iso),
  );
