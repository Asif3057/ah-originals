// SERVER ONLY. Sends email through Resend (https://resend.com).
//
// .env.local:
//   RESEND_API_KEY       Resend → API Keys
//   EMAIL_FROM           e.g. "AH Originals <orders@ahoriginals.pk>" (a verified domain)
//   ORDER_NOTIFY_EMAIL   where new-order alerts go; several allowed, comma separated
// Without RESEND_API_KEY and EMAIL_FROM, nothing is sent (orders still work).

import "server-only";

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export const ownerEmails = () =>
  (process.env.ORDER_NOTIFY_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))
    .slice(0, 5);

export interface Email {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey: string; // stops the same email going twice if a send is retried
}

export async function sendEmail(email: Email): Promise<boolean> {
  if (!emailConfigured() || email.to.length === 0) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": email.idempotencyKey,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
        ...(email.replyTo ? { reply_to: email.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Email "${email.subject}" failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`Email "${email.subject}" failed`, err);
    return false;
  }
}
