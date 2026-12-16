// SERVER ONLY. Order confirmation emails: one to the customer, one to the
// store owner (ORDER_NOTIFY_EMAIL). Plain, brand-styled HTML with a text
// version. Every customer-supplied value is HTML-escaped.

import "server-only";
import { site } from "@/data/site";
import { TRANSFER_OPTIONS, type CheckoutInput } from "./checkout";
import { ownerEmails, sendEmail } from "./email";
import { formatPKR } from "./format";
import type { OrderLine } from "./order-types";
import { absoluteUrl } from "./seo";

export interface OrderEmailData {
  id: string;
  orderNumber: string;
  customer: { name: string; mobile: string; email: string };
  city: string;
  address: string;
  landmark: string;
  payment: CheckoutInput["payment"];
  transferVia?: string;
  lines: OrderLine[];
  subtotal: number;
  shipping: number;
  total: number;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FONT = "font-family:Helvetica,Arial,sans-serif;";
const INK = "#111111";
const SAND = "#E9E1D6";
const MUTED = "color:#6b6b6b;";

const paymentLabel = (o: OrderEmailData) =>
  o.payment === "cod"
    ? "Cash on Delivery"
    : `${TRANSFER_OPTIONS.find((t) => t.key === o.transferVia)?.label ?? "Transfer"} (screenshot received)`;

const trackUrl = (o: OrderEmailData) => absoluteUrl(`/track-order?order=${encodeURIComponent(o.orderNumber)}`);

function itemsTable(o: OrderEmailData): string {
  const rows = o.lines
    .map(
      (l) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #eeeeee;${FONT}font-size:14px;">${esc(l.name)}<br>
          <span style="${MUTED}font-size:12px;">${esc(l.colour)} / ${esc(l.size)} &middot; Qty ${l.quantity}</span></td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #eeeeee;${FONT}font-size:14px;white-space:nowrap;">${formatPKR(l.lineTotal)}</td>
      </tr>`,
    )
    .join("");
  const total = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 0;${FONT}font-size:14px;${bold ? "font-weight:bold;" : MUTED}">${label}</td>
     <td align="right" style="padding:4px 0;${FONT}font-size:14px;${bold ? "font-weight:bold;" : ""}">${value}</td></tr>`;
  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation">${rows}
    <tr><td colspan="2" style="height:8px"></td></tr>
    ${total("Subtotal", formatPKR(o.subtotal))}
    ${total("Delivery", o.shipping === 0 ? "Free" : formatPKR(o.shipping))}
    ${total("Total", formatPKR(o.total), true)}
    ${total("Payment", esc(paymentLabel(o)))}
  </table>`;
}

function layout(title: string, inner: string): string {
  const contact = [
    site.whatsapp ? `WhatsApp +${esc(site.whatsapp)}` : "",
    site.email ? `<a href="mailto:${esc(site.email)}" style="color:${INK};">${esc(site.email)}</a>` : "",
  ]
    .filter(Boolean)
    .join(" &middot; ");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr><td align="center" style="padding:32px 16px;">
<table width="560" cellpadding="0" cellspacing="0" role="presentation" style="width:100%;max-width:560px;color:${INK};">
  <tr><td style="${FONT}font-size:18px;font-weight:bold;letter-spacing:6px;padding-bottom:28px;">AH ORIGINALS</td></tr>
  ${inner}
  <tr><td style="padding-top:32px;border-top:1px solid #eeeeee;${FONT}font-size:12px;${MUTED}line-height:1.6;">
    ${contact ? `${contact}<br>` : ""}<a href="${absoluteUrl("/")}" style="color:${INK};">${esc(absoluteUrl("/").replace(/^https?:\/\//, "").replace(/\/$/, ""))}</a>
  </td></tr>
</table></td></tr></table></body></html>`;
}

const p = (html: string, style = "") =>
  `<tr><td style="${FONT}font-size:14px;line-height:1.6;padding-bottom:16px;${style}">${html}</td></tr>`;

export function customerEmail(o: OrderEmailData) {
  const first = o.customer.name.trim().split(/\s+/)[0];
  const next =
    o.payment === "transfer"
      ? "We'll check your payment, then confirm your order by call or WhatsApp."
      : `We'll call or WhatsApp you to confirm your order. Please keep ${formatPKR(o.total)} ready to pay the courier in cash.`;
  const html = layout(
    `Order ${o.orderNumber} confirmed`,
    `${p(`<span style="font-size:22px;font-weight:bold;">Thank you, ${esc(first)}!</span>`)}
     ${p(`We've received your order. ${esc(next)} Delivery usually takes ${esc(site.deliveryTime)}.`)}
     <tr><td style="background:${SAND};padding:16px 20px;${FONT}">
       <span style="font-size:11px;letter-spacing:2px;${MUTED}">ORDER NUMBER</span><br>
       <span style="font-size:20px;font-weight:bold;letter-spacing:1px;">${esc(o.orderNumber)}</span>
     </td></tr>
     <tr><td style="height:20px"></td></tr>
     <tr><td>${itemsTable(o)}</td></tr>
     <tr><td style="height:20px"></td></tr>
     ${p(`<strong>Delivering to</strong><br>${esc(o.customer.name)}<br>${esc(o.address)}${o.landmark ? `<br>Landmark: ${esc(o.landmark)}` : ""}<br>${esc(o.city)}<br>${esc(o.customer.mobile)}`)}
     <tr><td style="padding:8px 0 24px;"><a href="${trackUrl(o)}" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;${FONT}font-size:12px;font-weight:bold;letter-spacing:3px;padding:14px 28px;">TRACK YOUR ORDER</a></td></tr>
     ${p(`Need to change something? Reply to this email or message us on WhatsApp with your order number. Exchanges are easy within ${site.exchangeDays} days of delivery.`, MUTED)}`,
  );
  const text = [
    `Thank you, ${first}!`,
    "",
    `We've received your order ${o.orderNumber}. ${next} Delivery usually takes ${site.deliveryTime}.`,
    "",
    ...o.lines.map((l) => `- ${l.name} (${l.colour} / ${l.size}) x ${l.quantity}: ${formatPKR(l.lineTotal)}`),
    "",
    `Subtotal: ${formatPKR(o.subtotal)}`,
    `Delivery: ${o.shipping === 0 ? "Free" : formatPKR(o.shipping)}`,
    `Total: ${formatPKR(o.total)}`,
    `Payment: ${paymentLabel(o)}`,
    "",
    `Delivering to: ${o.customer.name}, ${o.address}${o.landmark ? ` (landmark: ${o.landmark})` : ""}, ${o.city}`,
    "",
    `Track your order: ${trackUrl(o)}`,
  ].join("\n");
  return { subject: `Order ${o.orderNumber} received: thank you!`, html, text };
}

export function ownerEmail(o: OrderEmailData) {
  const adminUrl = absoluteUrl(`/admin/orders/${o.id}`);
  const html = layout(
    `New order ${o.orderNumber}`,
    `${p(`<span style="font-size:20px;font-weight:bold;">New order ${esc(o.orderNumber)}: ${formatPKR(o.total)}</span>`)}
     ${p(
       `<strong>${esc(o.customer.name)}</strong><br>${esc(o.customer.mobile)}<br>${esc(o.customer.email)}<br><br>${esc(o.address)}${o.landmark ? `<br>Landmark: ${esc(o.landmark)}` : ""}<br>${esc(o.city)}`,
     )}
     ${o.payment === "transfer" ? p("<strong>Transfer payment:</strong> check the screenshot in the admin panel before confirming.") : ""}
     <tr><td>${itemsTable(o)}</td></tr>
     <tr><td style="padding:24px 0;"><a href="${adminUrl}" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;${FONT}font-size:12px;font-weight:bold;letter-spacing:3px;padding:14px 28px;">OPEN IN ADMIN</a></td></tr>`,
  );
  const text = [
    `New order ${o.orderNumber}: ${formatPKR(o.total)}`,
    "",
    `${o.customer.name} | ${o.customer.mobile} | ${o.customer.email}`,
    `${o.address}${o.landmark ? ` (landmark: ${o.landmark})` : ""}, ${o.city}`,
    `Payment: ${paymentLabel(o)}`,
    "",
    ...o.lines.map((l) => `- ${l.name} (${l.colour} / ${l.size}) x ${l.quantity}: ${formatPKR(l.lineTotal)}`),
    "",
    `Open in admin: ${adminUrl}`,
  ].join("\n");
  return { subject: `New order ${o.orderNumber}: ${formatPKR(o.total)} (${o.city})`, html, text };
}

// Sends both emails. Never throws: a failed email must not affect the order.
export async function sendOrderEmails(o: OrderEmailData) {
  const c = customerEmail(o);
  const w = ownerEmail(o);
  await Promise.all([
    sendEmail({
      to: [o.customer.email],
      ...c,
      replyTo: site.email || ownerEmails()[0],
      idempotencyKey: `order-${o.orderNumber}-customer`,
    }),
    sendEmail({
      to: ownerEmails(),
      ...w,
      replyTo: o.customer.email,
      idempotencyKey: `order-${o.orderNumber}-owner`,
    }),
  ]);
}
