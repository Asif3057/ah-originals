// OpenNext config for the Cloudflare Workers build (see wrangler.jsonc).
// Not used by `next build` / Netlify.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

// All three run on the Workers free plan (no R2 needed):
// - KV holds cached pages and the catalogue data cache,
// - D1 records when the "catalog" tag was refreshed, so admin edits show at once,
// - a Durable Object queue runs the 5-minute background refreshes.
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: d1NextTagCache,
  queue: doQueue,
});
