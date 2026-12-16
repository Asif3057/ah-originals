// SERVER ONLY. Simple in-memory attempt counter, e.g. "10 failed order
// lookups per 15 minutes per connection". It resets when the server
// restarts, and with several server instances each counts separately.
// Good enough to slow down guessing; not a hard security boundary.

import "server-only";
import { headers } from "next/headers";

export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; first: number }>();
  const fresh = (key: string) => {
    const h = hits.get(key);
    if (h && Date.now() - h.first > windowMs) {
      hits.delete(key);
      return undefined;
    }
    return h;
  };
  return {
    blocked: (key: string) => (fresh(key)?.count ?? 0) >= max,
    hit(key: string) {
      const h = fresh(key);
      if (h) h.count++;
      else hits.set(key, { count: 1, first: Date.now() });
      if (hits.size > 10_000) hits.clear(); // keep memory bounded
    },
    clear: (key: string) => hits.delete(key),
  };
}

export async function clientAddress(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}
