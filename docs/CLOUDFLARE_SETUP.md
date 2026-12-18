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
| `.dev.vars` | Local preview only (`NEXTJS_ENV=development`), not committed |

The Worker uses these Cloudflare services, all included in the free plan.
`npm run cf:deploy` creates them on the first deploy, so you don't create them by hand:

- **Workers KV** (`NEXT_INC_CACHE_KV`): the cache of pages and catalogue data
- **D1** database `ah-originals-tag-cache` (`NEXT_TAG_CACHE_D1`): records when the
  catalogue changed, so admin edits show on the shop straight away
- **Durable Object** (`NEXT_CACHE_DO_QUEUE`): refreshes cached pages in the background every 5 minutes
- **Images** (`IMAGES`): resizes product photos (free: 5,000 different resizes a month;
  after that photos may fail to resize until the next month)

## Commands

```
npm run cf:preview   # build for Workers and run it locally at http://localhost:8787
npm run cf:deploy    # build and upload to Cloudflare (goes live on the Worker)
npm run cf:upload    # build and upload a new version WITHOUT making it live
```

`npm run dev` and `npm run build` are unchanged (Netlify still uses `next build`).

OpenNext warns that Windows isn't fully supported. The build and preview worked
on Windows when this was set up; if they ever fail, run them in WSL (Ubuntu on
Windows) or use Workers Builds (below), which builds on Linux.

## First-time setup

1. Create a free Cloudflare account, then on this computer run
   `npx wrangler login` (opens the browser to sign in).
2. Switch to the branch: `git checkout cloudflare`, then `npm install`.
3. Make sure `.env.local` has the real `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and
   `SITE_URL` (the build reads the catalogue from Supabase).
4. `npm run cf:deploy`. The first time, Wrangler asks to create the KV
   namespace and D1 database: say yes. At the end it prints the address,
   e.g. `https://ah-originals.<your-subdomain>.workers.dev`.
5. In the Cloudflare dashboard: **Workers & Pages → ah-originals → Settings →
   Variables and Secrets**, add every variable in the table below. Use type
   **Secret** for the secrets, **Text** for the rest. Then deploy again
   (`npm run cf:deploy`) or press **Deploy** in the dashboard so they take effect.
6. Open `/admin` on the Workers address and sign in to check it works.

`cf:deploy` uses `--keep-vars`, so deploying never wipes the variables you set
in the dashboard.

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
when you build on your own computer. `cf:deploy` and `cf:upload` run
`scripts/cf-strip-env.mjs` after the build to empty them again, so your
Supabase key and admin password are never uploaded inside the code. The
deployed Worker reads them only from the dashboard (step 5).

## Optional: deploy automatically from GitHub (Workers Builds)

Instead of `npm run cf:deploy` on your computer, Cloudflare can build every
push to the `cloudflare` branch:

1. Dashboard → **Workers & Pages → ah-originals → Settings → Build** → connect
   the GitHub repository, branch `cloudflare`.
2. Build command: `npx opennextjs-cloudflare build`
3. Deploy command: `npx opennextjs-cloudflare deploy -- --keep-vars`
4. Under **Build variables and secrets** add `SUPABASE_URL`,
   `SUPABASE_SECRET_KEY` (as a secret) and `SITE_URL`: the build needs them to
   read the catalogue. (The runtime variables from step 5 above are still
   needed separately.)

## Keeping the branch up to date

When `main` changes (new features for the live site), bring them over:

```
git checkout cloudflare
git merge main
npm install
npm run cf:preview   # check it still works
npm run cf:deploy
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
`npx wrangler deploy --dry-run --outdir .open-next/dry-run` (look at "Total Upload").
To make it smaller:

- Remove npm packages the server code doesn't use.
- Don't import large files (fonts, JSON, images) into server code. Put them in
  `public/` (served as static files, which don't count) or in Supabase.
- The Workers Paid plan has the same 64 MB limit, so paying doesn't help with
  size; only the steps above do.
