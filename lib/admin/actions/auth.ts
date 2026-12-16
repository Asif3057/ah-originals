"use server";

import { redirect } from "next/navigation";
import {
  adminConfigured,
  clearFailures,
  clientAddress,
  endSession,
  loginBlocked,
  passwordMatches,
  recordFailure,
  startSession,
} from "../auth";

export async function login(_prev: { error?: string } | null, form: FormData): Promise<{ error?: string }> {
  if (!adminConfigured()) {
    return { error: "The admin password isn't set up yet. See docs/SUPABASE_SETUP.md, step 6." };
  }
  const ip = await clientAddress();
  if (loginBlocked(ip)) {
    return { error: "Too many wrong attempts. Please wait 15 minutes and try again." };
  }
  const password = form.get("password");
  if (typeof password !== "string" || !passwordMatches(password)) {
    recordFailure(ip);
    await new Promise((r) => setTimeout(r, 500)); // slows down guessing
    return { error: "Wrong password" };
  }
  clearFailures(ip);
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}
