// Shared Tailwind classes for the admin panel, so its forms look consistent.
// Text box without a width, for inline fields (add w-44 etc.)
export const inputBase =
  "border border-black/20 bg-white px-3 py-2 text-sm outline-none focus:border-ink disabled:bg-black/5";
export const input =
  "w-full border border-black/20 bg-white px-3 py-2 text-sm outline-none focus:border-ink disabled:bg-black/5";
export const label = "block text-xs font-medium text-black/70";
export const btn =
  "inline-flex items-center justify-center gap-2 bg-ink px-5 py-2.5 font-heading text-[11px] font-semibold tracking-[0.2em] text-white uppercase hover:bg-brown disabled:cursor-not-allowed disabled:bg-black/30";
export const btnOutline =
  "inline-flex items-center justify-center gap-2 border border-black/20 px-4 py-2 text-xs font-medium hover:border-ink disabled:cursor-not-allowed disabled:opacity-40";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 border border-black/20 px-4 py-2 text-xs font-medium text-black/70 hover:border-ink hover:text-ink";
export const h1 = "font-heading text-xl font-semibold tracking-[0.15em] uppercase";
export const card = "border border-black/10 bg-white p-5";
