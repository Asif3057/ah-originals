// SERVER ONLY. Admin panel sign-in.
//
// One shared password (ADMIN_PASSWORD in .env.local). Signing in sets a
// signed, HttpOnly cookie that lasts 12 hours. The signature uses
// ADMIN_SESSION_SECRET and the password itself, so changing either one signs
// everybody out.
//
// Every admin page checks isAdmin() (app/admin/(panel)/layout.tsx) and every
// admin server action starts with requireAdmin(). Both are needed: a layout
// check alone does not protect server actions.

import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "ah_admin";
const MAX_AGE = 60 * 60 * 12; // seconds

const sha256 = (s: string) => createHash("sha256").update(s).digest();

// The password must be at least 10 characters and the secret at least 32.
export function adminConfigured(): boolean {
  const pw = process.env.ADMIN_PASSWORD ?? "";
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";
  return pw.length >= 10 && secret.length >= 32;
}

function sign(payload: string): string {
  const key = `${process.env.ADMIN_SESSION_SECRET}|${sha256(process.env.ADMIN_PASSWORD ?? "").toString("hex")}`;
  return createHmac("sha256", key).update(payload).digest("base64url");
}

function safeEqual(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

export function passwordMatches(attempt: string): boolean {
  if (!adminConfigured()) return false;
  // Compare hashes so the time taken doesn't reveal the password's length
  return safeEqual(sha256(attempt), sha256(process.env.ADMIN_PASSWORD!));
}

export async function startSession() {
  const payload = `v1.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function isAdmin(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE)?.value; // read first: keeps admin pages per-request
  if (!adminConfigured()) return false;
  if (!value) return false;
  const [version, exp, sig] = value.split(".");
  if (version !== "v1" || !exp || !sig) return false;
  if (!safeEqual(Buffer.from(sig), Buffer.from(sign(`${version}.${exp}`)))) return false;
  return Number(exp) > Date.now() / 1000;
}

// Call first in every admin server action.
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

// ---------- slowing down password guessing ----------
// After 5 wrong passwords from one address, sign-in is blocked for 15 minutes.
// Kept in memory: it resets when the server restarts, and on hosting with
// several server instances each one counts separately.

const WINDOW = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map<string, { count: number; first: number }>();

export async function clientAddress(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}

export function loginBlocked(ip: string): boolean {
  const f = fails.get(ip);
  if (!f) return false;
  if (Date.now() - f.first > WINDOW) {
    fails.delete(ip);
    return false;
  }
  return f.count >= MAX_FAILS;
}

export function recordFailure(ip: string) {
  const f = fails.get(ip);
  if (!f || Date.now() - f.first > WINDOW) fails.set(ip, { count: 1, first: Date.now() });
  else f.count++;
}

export const clearFailures = (ip: string) => fails.delete(ip);

// Call first in every admin PAGE. Pages render separately from the layout
// (on client navigation only the page may run), so each one checks for
// itself. Returns false when Supabase isn't connected yet: the page then
// renders nothing and the layout shows the setup notice.
export async function adminPage(): Promise<boolean> {
  await requireAdmin();
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}
