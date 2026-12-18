// Deploys an already-built Worker (run `npm run cf:build` first).
// Used by `npm run cf:deploy` and as the Workers Builds deploy command.
//
// `opennextjs-cloudflare deploy` fills the KV/D1 cache BEFORE deploying. On the
// very first deploy the Worker doesn't exist yet, so Wrangler can't find the
// KV namespace and D1 database it is meant to create ("This Worker does not
// exist on your account [code: 10007]"). This script swaps the order:
//   1. `wrangler deploy` creates the Worker and its KV namespace and D1 database,
//   2. `opennextjs-cloudflare populateCache remote` then fills them.
// Until step 2 finishes (a few seconds) pages are simply rendered on demand.
import { spawnSync } from "node:child_process";

function run(args, env = {}) {
  const result = spawnSync("npx", args, {
    stdio: "inherit",
    shell: true, // finds npx.cmd on Windows
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    console.error(`cf-deploy: "npx ${args.join(" ")}" failed.`);
    process.exit(result.status ?? 1);
  }
}

// OPEN_NEXT_DEPLOY stops Wrangler from handing the deploy back to OpenNext.
// --keep-vars keeps the variables and secrets set in the Cloudflare dashboard.
run(["wrangler", "deploy", "--keep-vars"], { OPEN_NEXT_DEPLOY: "true" });
run(["opennextjs-cloudflare", "populateCache", "remote"]);
