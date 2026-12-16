"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCartLines, type CartLine } from "@/components/cart/useCartLines";
import ProductImage from "@/components/ProductImage";
import { ChevronDownIcon } from "@/components/icons";
import { OTHER_CITY, cities } from "@/data/shipping";
import { paymentAccounts, site } from "@/data/site";
import {
  SCREENSHOT_TYPES,
  TRANSFER_OPTIONS,
  emptyCheckout,
  shippingFor,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutInput,
  type TransferVia,
} from "@/lib/checkout";
import { formatPKR } from "@/lib/format";

const LAST_ORDER_KEY = "ah-last-order"; // read by /checkout/thank-you

const label = "mb-1.5 block text-xs font-medium";
const input =
  "w-full border bg-white px-3.5 py-3 text-base outline-none transition-colors focus:border-ink md:text-sm";
const sectionTitle = "font-heading text-xs font-semibold tracking-[0.2em] uppercase";

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, subtotal, items, loaded, hasProblems, clear } = useCartLines();

  const [form, setForm] = useState<CheckoutInput>(emptyCheckout);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitted, setSubmitted] = useState(false); // show errors live after first attempt
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const [cartErrors, setCartErrors] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);

  const shipping = form.city ? shippingFor(form.city, subtotal) : null;
  const total = subtotal + (shipping ?? 0);

  const currentErrors = useMemo(
    () => validateCheckout(form, screenshot ? { size: screenshot.size, type: screenshot.type } : null),
    [form, screenshot],
  );
  useEffect(() => {
    if (submitted) setErrors(currentErrors);
  }, [currentErrors, submitted]);

  useEffect(() => {
    if (!screenshot) return setPreview(null);
    const url = URL.createObjectURL(screenshot);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [screenshot]);

  const set = <K extends keyof CheckoutInput>(k: K, v: CheckoutInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status !== "idle") return;
    setSubmitted(true);
    setServerError(null);
    setCartErrors([]);
    setErrors(currentErrors);
    if (Object.keys(currentErrors).length) {
      // Move to the first problem
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
      );
      return;
    }

    setStatus("sending");
    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => body.append(k, v));
    body.append("items", JSON.stringify(items));
    if (form.payment === "transfer" && screenshot) body.append("screenshot", screenshot);

    try {
      const res = await fetch("/api/orders", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        if (data.cartErrors) setCartErrors(data.cartErrors);
        setServerError(data.error ?? (data.cartErrors ? null : "Please check the highlighted fields."));
        setStatus("idle");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(data));
      setStatus("done");
      clear();
      router.replace(`/checkout/thank-you?order=${encodeURIComponent(data.orderNumber)}`);
    } catch {
      setServerError("Connection problem. Please check your internet and try again.");
      setStatus("idle");
    }
  }

  if (!loaded || status === "done") {
    return <div className="mx-auto max-w-6xl px-5 py-24 text-center text-sm text-black/50">{status === "done" ? "Placing your order…" : ""}</div>;
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="text-2xl font-semibold">Checkout</h1>
        <p className="mt-4 text-sm text-black/60">Your cart is empty.</p>
        <Link href="/new-in" className="mt-8 inline-block bg-ink px-8 py-4 font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase hover:bg-brown">
          Continue shopping
        </Link>
      </div>
    );
  }

  const err = (k: keyof CheckoutErrors) =>
    errors[k] ? <p id={`${k}-error`} className="mt-1.5 text-xs text-sale">{errors[k]}</p> : null;
  const aria = (k: keyof CheckoutErrors) => ({
    "aria-invalid": errors[k] ? ("true" as const) : undefined,
    "aria-describedby": errors[k] ? `${k}-error` : undefined,
  });
  const border = (k: keyof CheckoutErrors) => (errors[k] ? "border-sale" : "border-black/20");

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-14">
      <h1 className="text-2xl font-semibold md:text-3xl">Checkout</h1>
      <p className="mt-2 text-sm text-black/60">
        Checking out as a guest. <Link href="/cart" className="underline">Back to cart</Link>
      </p>

      {/* Mobile summary */}
      <details className="mt-6 border border-black/10 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-4 text-sm [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            Show order summary <ChevronDownIcon className="h-4 w-4" />
          </span>
          <span className="font-semibold">{formatPKR(total)}</span>
        </summary>
        <div className="border-t border-black/10 px-4 py-4">
          <Summary lines={lines} subtotal={subtotal} shipping={shipping} total={total} />
        </div>
      </details>

      {(serverError || cartErrors.length > 0 || hasProblems) && (
        <div role="alert" className="mt-6 border border-sale/30 bg-sale/5 px-4 py-3 text-sm">
          {serverError && <p>{serverError}</p>}
          {cartErrors.length > 0 && (
            <>
              <p>Some items in your cart have changed:</p>
              <ul className="mt-1 list-disc pl-5">{cartErrors.map((m) => <li key={m}>{m}</li>)}</ul>
            </>
          )}
          {(cartErrors.length > 0 || hasProblems) && (
            <Link href="/cart" className="mt-2 inline-block underline">Update your cart</Link>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-16">
        <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-10">
          {/* Contact */}
          <fieldset className="space-y-4">
            <legend className={`${sectionTitle} mb-4`}>1. Contact</legend>
            <div>
              <label htmlFor="name" className={label}>Full name</label>
              <input id="name" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} className={`${input} ${border("name")}`} {...aria("name")} />
              {err("name")}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="mobile" className={label}>Mobile number</label>
                <input id="mobile" type="tel" inputMode="tel" autoComplete="tel" placeholder="03XX XXXXXXX" value={form.mobile} onChange={(e) => set("mobile", e.target.value)} className={`${input} ${border("mobile")}`} {...aria("mobile")} />
                {err("mobile") ?? <p className="mt-1.5 text-xs text-black/50">We&apos;ll call or WhatsApp to confirm your order.</p>}
              </div>
              <div>
                <label htmlFor="email" className={label}>Email</label>
                <input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => set("email", e.target.value)} className={`${input} ${border("email")}`} {...aria("email")} />
                {err("email")}
              </div>
            </div>
          </fieldset>

          {/* Delivery */}
          <fieldset className="space-y-4">
            <legend className={`${sectionTitle} mb-4`}>2. Delivery address</legend>
            <div>
              <label htmlFor="city" className={label}>City</label>
              <select id="city" autoComplete="address-level2" value={form.city} onChange={(e) => set("city", e.target.value)} className={`${input} ${border("city")} cursor-pointer`} {...aria("city")}>
                <option value="">Select your city</option>
                {cities.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                <option value={OTHER_CITY}>Other (not listed)</option>
              </select>
              {err("city")}
            </div>
            {form.city === OTHER_CITY && (
              <div>
                <label htmlFor="otherCity" className={label}>Your city or town</label>
                <input id="otherCity" value={form.otherCity} onChange={(e) => set("otherCity", e.target.value)} className={`${input} ${border("otherCity")}`} {...aria("otherCity")} />
                {err("otherCity")}
              </div>
            )}
            <div>
              <label htmlFor="address" className={label}>Address</label>
              <textarea id="address" rows={3} autoComplete="street-address" placeholder="House / flat number, street, area" value={form.address} onChange={(e) => set("address", e.target.value)} className={`${input} ${border("address")} resize-none`} {...aria("address")} />
              {err("address")}
            </div>
            <div>
              <label htmlFor="landmark" className={label}>Nearest landmark <span className="font-normal text-black/50">(optional)</span></label>
              <input id="landmark" placeholder="e.g. near Jamia Masjid, opposite Bank Alfalah" value={form.landmark} onChange={(e) => set("landmark", e.target.value)} className={`${input} ${border("landmark")}`} {...aria("landmark")} />
              {err("landmark")}
            </div>
          </fieldset>

          {/* Payment */}
          <fieldset>
            <legend className={`${sectionTitle} mb-4`}>3. Payment</legend>
            <div className="divide-y divide-black/10 border border-black/15">
              <PaymentOption
                checked={form.payment === "cod"}
                onSelect={() => set("payment", "cod")}
                title="Cash on Delivery"
                text="Pay in cash when your order arrives."
              />
              <PaymentOption
                checked={form.payment === "transfer"}
                onSelect={() => set("payment", "transfer")}
                title="Bank / JazzCash / Easypaisa transfer"
                text="Transfer the total, then upload a screenshot of the payment."
              >
                <div className="space-y-5">
                  <div role="radiogroup" aria-label="Transfer method" className="flex flex-wrap gap-2">
                    {TRANSFER_OPTIONS.map((o) => (
                      <button
                        type="button"
                        key={o.key}
                        role="radio"
                        aria-checked={form.transferVia === o.key}
                        onClick={() => set("transferVia", o.key)}
                        className={`border px-4 py-2 text-sm ${form.transferVia === o.key ? "border-ink bg-ink text-white" : "border-black/20 hover:border-ink"}`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                  {err("transferVia")}

                  {form.transferVia && <AccountDetails via={form.transferVia} total={total} />}

                  <div>
                    <p className={label}>Payment screenshot</p>
                    {preview ? (
                      <div className="flex items-center gap-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={preview} alt="Your payment screenshot" className="h-24 w-24 border border-black/10 object-cover" />
                        <div className="text-xs">
                          <p className="max-w-[200px] truncate">{screenshot?.name}</p>
                          <button type="button" onClick={() => setScreenshot(null)} className="mt-2 underline">Remove</button>
                        </div>
                      </div>
                    ) : (
                      <label className={`flex cursor-pointer flex-col items-center justify-center border border-dashed px-4 py-6 text-center text-sm hover:border-ink ${errors.screenshot ? "border-sale" : "border-black/30"}`}>
                        <span>Tap to upload screenshot</span>
                        <span className="mt-1 text-xs text-black/50">JPG, PNG or WebP, up to 5 MB</span>
                        <input
                          type="file"
                          accept={SCREENSHOT_TYPES.join(",")}
                          className="sr-only"
                          aria-invalid={errors.screenshot ? "true" : undefined}
                          onChange={(e) => setScreenshot(e.target.files?.[0] ?? null)}
                        />
                      </label>
                    )}
                    {err("screenshot")}
                  </div>
                </div>
              </PaymentOption>
            </div>
          </fieldset>

          <div>
            <button
              type="submit"
              disabled={status === "sending" || hasProblems}
              className="w-full bg-ink py-4 font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase transition-colors hover:bg-brown disabled:cursor-not-allowed disabled:bg-black/40"
            >
              {status === "sending" ? "Placing order…" : `Place order · ${formatPKR(total)}`}
            </button>
            <p className="mt-3 text-center text-xs text-black/50">
              Delivery in {site.deliveryTime}. Easy {site.exchangeDays}-day exchange.
            </p>
          </div>
        </form>

        <aside className="hidden h-fit border border-black/10 p-6 lg:sticky lg:top-28 lg:block">
          <h2 className="mb-4 text-sm font-semibold">Order summary</h2>
          <Summary lines={lines} subtotal={subtotal} shipping={shipping} total={total} />
        </aside>
      </div>
    </div>
  );
}

function PaymentOption({
  checked,
  onSelect,
  title,
  text,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={checked ? "bg-sand/40" : ""}>
      <label className="flex cursor-pointer items-start gap-3 px-4 py-4">
        <input type="radio" name="payment" checked={checked} onChange={onSelect} className="mt-0.5 h-4 w-4 accent-ink" />
        <span>
          <span className="block text-sm font-medium">{title}</span>
          <span className="mt-0.5 block text-xs text-black/60">{text}</span>
        </span>
      </label>
      {checked && children && <div className="px-4 pb-5 pl-11">{children}</div>}
    </div>
  );
}

function AccountDetails({ via, total }: { via: TransferVia; total: number }) {
  const rows: [string, string][] =
    via === "bank"
      ? [
          ["Bank", paymentAccounts.bank.bankName],
          ["Account title", paymentAccounts.bank.accountTitle],
          ["Account number", paymentAccounts.bank.accountNumber],
          ["IBAN", paymentAccounts.bank.iban],
        ]
      : [
          ["Account title", paymentAccounts[via].accountTitle],
          [via === "jazzcash" ? "JazzCash number" : "Easypaisa number", paymentAccounts[via].number],
        ];
  const missing = rows.some(([, v]) => !v);
  return (
    <div className="border border-black/10 bg-white p-4 text-sm">
      <p className="text-xs text-black/60">
        Send exactly <strong className="text-ink">{formatPKR(total)}</strong> to:
      </p>
      {missing ? (
        <p className="mt-2 text-xs text-brown">[Account details not set yet: add them in data/site.ts → paymentAccounts]</p>
      ) : (
        <dl className="mt-2 space-y-1">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-black/60">{k}</dt>
              <dd className="text-right font-medium select-all">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function Summary({
  lines,
  subtotal,
  shipping,
  total,
}: {
  lines: CartLine[];
  subtotal: number;
  shipping: number | null;
  total: number;
}) {
  return (
    <div>
      <ul className="space-y-4">
        {lines.map((l) => (
          <li key={`${l.slug}-${l.colour}-${l.size}`} className="flex gap-3">
            <div className="relative w-14 shrink-0">
              <ProductImage image={l.image} sizes="56px" />
              <span className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] text-white">
                {l.quantity}
              </span>
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate">{l.product.name}</p>
              <p className="text-xs text-black/50">{l.colour} / {l.size}</p>
            </div>
            <p className="text-sm">{formatPKR(l.lineTotal)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-6 space-y-2 border-t border-black/10 pt-4 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatPKR(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Delivery</dt>
          <dd className={shipping === null ? "text-black/50" : ""}>
            {shipping === null ? "Select your city" : shipping === 0 ? "Free" : formatPKR(shipping)}
          </dd>
        </div>
        <div className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatPKR(total)}</dd>
        </div>
      </dl>
      {shipping !== 0 && subtotal < site.freeDeliveryThreshold && (
        <p className="mt-3 text-xs text-black/50">
          Add {formatPKR(site.freeDeliveryThreshold - subtotal)} more for free delivery.
        </p>
      )}
    </div>
  );
}
