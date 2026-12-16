// SERVER ONLY. The Supabase client used by the website and admin panel.
//
// It uses the SECRET key from .env.local, which can read and change
// everything, so it must never reach the browser. The `server-only` import
// makes the build fail if a browser component ever imports this file.

import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const PRODUCT_BUCKET = "product-images";
export const SCREENSHOT_BUCKET = "payment-screenshots";

let client: SupabaseClient | null = null;

// True once SUPABASE_URL and SUPABASE_SECRET_KEY are set in .env.local
export const supabaseConfigured = () =>
  Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);

export function supabase(): SupabaseClient {
  if (!supabaseConfigured()) {
    throw new Error("Supabase is not set up: add SUPABASE_URL and SUPABASE_SECRET_KEY to .env.local");
  }
  client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
