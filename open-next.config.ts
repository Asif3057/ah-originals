// OpenNext config for the Cloudflare Workers build (see wrangler.jsonc).
// Not used by `next build` / Netlify.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

// All on the Workers free plan (no R2, no Durable Objects):
// - KV holds cached pages and the catalogue data cache,
// - D1 records when the "catalog" tag was refreshed, so admin edits show at once,
// - the memory queue refreshes stale pages in the background by calling the
//   Worker itself (WORKER_SELF_REFERENCE). Enough for a shop this size.
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: d1NextTagCache,
  queue: memoryQueue,
});
