// Run after `opennextjs-cloudflare build`, before deploy/upload.
//
// OpenNext copies the values from .env / .env.local into the Worker bundle
// (.open-next/cloudflare/next-env.mjs). For a deploy built on your own computer
// that would upload the Supabase secret key, admin password etc. inside the
// Worker code. This empties that file, so the deployed Worker only reads the
// variables and secrets set in the Cloudflare dashboard.
import { existsSync, writeFileSync } from "node:fs";

const file = ".open-next/cloudflare/next-env.mjs";
if (!existsSync(file)) {
  console.error(`cf-strip-env: ${file} not found. Run the Cloudflare build first.`);
  process.exit(1);
}
writeFileSync(file, ["production", "development", "test"].map((m) => `export const ${m} = {};\n`).join(""));
console.log("cf-strip-env: removed .env values from the Worker bundle (they come from Cloudflare settings instead).");
