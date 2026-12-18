# Cloudflare Workers (standby copy of the shop)

The live shop runs on **Netlify** from the `main` branch. This guide sets up a
second copy on **Cloudflare Workers (free plan)** from the `cloudflare` branch,
so you have a standby if Netlify ever has problems. Both copies use the same
Supabase database, so products, stock and orders are shared.

It uses Cloudflare's **OpenNext adapter** (`@opennextjs/cloudflare`). Cloudflare's
newer option, vinext, is still in beta, so OpenNext is the safer choice for a shop.

## What lives where

| File | What it does |
|---|---|
| `wrangler.jsonc` | Worker name, settings and the storage it uses (see below) |
| `open-next.config.ts` | Tells OpenNext which Cloudflare storage to use for the page cache |
| `public/_headers` | Long browser cache for Next.js's hashed files |
| `scripts/cf-strip-env.mjs` | Removes `.env.local` values from the Worker before upload (see "Secrets") |
| `scripts/cf-deploy.mjs` | Deploys the built Worker, then fills its cache (works on the very first deploy) |
| `.dev.vars` | Local preview only (`NEXTJS_ENV=development`), not committed |

The Worker uses these Cloudflare services, all included in the free plan.
The first deploy creates them, so you don't create them by hand:

- **Workers KV** (`NEXT_INC_CACHE_KV`): the cache of pages and catalogue data
- **D1** database `ah-originals-tag-cache` (`NEXT_TAG_CACHE_D1`): records when the
  catalogue changed, so admin edits show on the shop straight away
- **Images** (`IMAGES`): resizes product photos (free: 5,000 different resizes a month;
  after that photos may fail to resize until the next month)

Cached pages are refreshed in the background by the Worker calling itself
(`WORKER_SELF_REFERENCE`, OpenNext's "memory queue"). No Durable Objects needed.

## Commands

```
npm run cf:build     # build for Workers (this is the Workers Builds build command)
npm run cf:preview   # build for Workers and run it locally at http://localhost:8787
npm run cf:deploy    # build and deploy from this computer (goes live on the Worker)
npm run cf:upload    # build and upload a new version WITHOUT making it live
```

`npm run dev` and `npm run build` are unchanged (Netlify still uses `next build`).

OpenNext warns that Windows isn't fully supported, so the recommended way to
deploy is **Workers Builds**: Cloudflare builds the `cloudflare` branch on its
own Linux servers every time you push. `cf:preview` on Windows is fine for a
quick local check.

## First-time setup (Workers Builds, recommended)

1. Create a free Cloudflare account.
2. Dashboard → **Workers & Pages → Create application → Import a repository**
   (Continue with GitHub). Allow access to the `ah-originals` repository and select it.
3. On the "Set up your application" page enter:

   | Field | Value |
   |---|---|
   | Project name | `ah-originals` (must match `name` in `wrangler.jsonc`) |
   | Build command | `npm run cf:build` |
   | Deploy command | `node scripts/cf-deploy.mjs` |
   | Non-production branch deploy command | `npx wrangler versions upload` (default; not used, see step 5) |
   | Path / Root directory (under Advanced) | `/` (leave the default: the repository root) |

   Under **Advanced settings → Build variables** add these three (the build reads
   the catalogue from Supabase):

   | Name | Value | Type |
   |---|---|---|
   | `SUPABASE_URL` | same as in `.env.local` | Text |
   | `SUPABASE_SECRET_KEY` | same as in `.env.local` | **Secret** (click Encrypt) |
   | `SITE_URL` | your main (Netlify) domain, e.g. `https://your-domain` | Text |

   Leave the API token on "Create new token". Click **Create and deploy**.
4. The first build may run on `main` (which has no Cloudflare files) and fail.
   That's expected. Go to **ah-originals → Settings → Build → Branch control**:
   set **Production branch** to `cloudflare` and switch **off** "Builds for
   non-production branches" (so pushes to `main` don't build here). Save, then
   **Deployments → View build → Retry build** (or push to `cloudflare`).
5. When the build is green, go to **Settings → Variables and Secrets** and add
   every variable in the table below (type **Secret** for the secrets, **Text**
   for the rest). These are the *runtime* variables, separate from the build
   variables in step 3. Saving deploys them. The address is shown at the top,
   e.g. `https://ah-originals.<your-subdomain>.workers.dev`.
6. Open `/admin` on the Workers address and sign in to check it works.

From now on every push to the `cloudflare` branch builds and deploys automatically.
The deploy uses `--keep-vars`, so it never wipes the variables you set in the dashboard.

### Why the first deploy works

`opennextjs-cloudflare deploy` fills the KV/D1 cache *before* deploying, which
fails with "This Worker does not exist on your account [code: 10007]" when the
Worker is new. `scripts/cf-deploy.mjs` runs `wrangler deploy` first (which
creates the Worker, the KV namespace and the D1 database), then fills the cache.

### Deploying from this computer instead

Possible, but OpenNext isn't fully supported on Windows (use WSL if it fails):
run `npx wrangler login`, make sure `.env.local` has the real `SUPABASE_URL`,
`SUPABASE_SECRET_KEY` and `SITE_URL`, then `npm run cf:deploy`. Add the runtime
variables as in step 5.

## Environment variables

| Name | Secret? | Needed for |
|---|---|---|
| `SUPABASE_URL` | No (but keep it private) | Database, photos. Also needed at **build** time |
| `SUPABASE_SECRET_KEY` | **Secret** | Database access (full access, never share). Also needed at **build** time |
| `ADMIN_PASSWORD` | **Secret** | Admin sign-in |
| `ADMIN_SESSION_SECRET` | **Secret** | Signs the admin cookie. Use the same value as Netlify, or a new one (then admins sign in again) |
| `RESEND_API_KEY` | **Secret** | Order emails |
| `EMAIL_FROM` | No | Order emails, e.g. `AH Originals <orders@your-domain>` |
| `ORDER_NOTIFY_EMAIL` | No | Where new-order alerts go |
| `SITE_URL` | No | Links in emails, SEO, sitemap. Also needed at **build** time |

`SITE_URL`: while this is a standby, set it to your **main domain** (the Netlify
one), so search engines treat the Netlify site as the real one and links in
emails point there. If you ever switch the domain over to Cloudflare, it stays
correct.

The Workers free plan allows up to 64 variables, so there's plenty of room.

## Secrets

OpenNext normally copies the values from `.env.local` into the Worker's code
when you build on your own computer. `cf:build` (used by `cf:deploy`, `cf:upload`
and Workers Builds) runs `scripts/cf-strip-env.mjs` after the build to empty them again, so your
Supabase key and admin password are never uploaded inside the code. The
deployed Worker reads them only from the dashboard (step 5).

## Keeping the branch up to date

When `main` changes (new features for the live site), bring them over:

```
git checkout cloudflare
git merge main
npm install
npm run cf:preview   # check it still works
git push             # Workers Builds deploys it
```

## Things to know about the free plan

- **Size:** the Worker is about 9 MB (2.1 MB compressed), well under the 64 MB
  limit. See "If the Worker gets too big" below.
- **CPU time: 10 ms per request on the free plan.** Most shop pages come from the
  cache and are fast. Pages built per visit (search, admin, order placing, share
  images) can go over 10 ms when busy, and Cloudflare then shows an error for
  that request. If that happens, the Workers Paid plan (US$5/month) raises it
  to 30 seconds.
- **100,000 requests a day** on the free plan.
- **Login and order-tracking attempt limits** are counted per Worker instance, as
  on Netlify. They slow down guessing; they aren't a hard limit.

## If the Worker gets too big

Check the size with `npm run cf:build` then
`npx wrangler deploy --dry-run --outdir .open-next/dry-run` (in PowerShell set
`$env:OPEN_NEXT_DEPLOY="true"` first) (look at "Total Upload").
To make it smaller:

- Remove npm packages the server code doesn't use.
- Don't import large files (fonts, JSON, images) into server code. Put them in
  `public/` (served as static files, which don't count) or in Supabase.
- The Workers Paid plan has the same 64 MB limit, so paying doesn't help with
  size; only the steps above do.
