# Setting up order emails

When someone places an order, the site sends two emails:

- **To the customer:** "Order AH-… received: thank you!", with their items, total, delivery address and a **Track your order** button.
- **To you:** "New order AH-…: Rs. X (City)", with the customer's details and an **Open in admin** button.

Emails are sent through **Resend** (resend.com). The free plan covers about 100 emails a day / 3,000 a month.
Until it's set up, orders still work; no emails are sent.

You need **your own domain** (e.g. `ahoriginals.pk`) to email customers. Without one, Resend only lets you send to your own address (fine for testing the "new order" alert).

---

## 1. Create a Resend account

1. Go to **https://resend.com** and click **Sign up**. Use the email address you want to receive new-order alerts on.
2. Confirm your email address.

## 2. Add and verify your domain

1. In Resend, click **Domains** in the sidebar → **+ Add domain**.
2. Type your domain (e.g. `ahoriginals.pk`). For region, choose the one closest to you. Click **Add**.
3. Resend shows a few **DNS records** (types TXT and MX). Keep this page open.
4. In another tab, sign in where you bought your domain (e.g. PKNIC, GoDaddy, Namecheap, Cloudflare) and open its **DNS settings**.
5. Add each record exactly as Resend shows it (Type, Name, Value). Save.
6. Back in Resend, click **Verify DNS records**. It can take from a few minutes to a few hours. Wait until the domain shows **Verified**.

## 3. Create an API key

1. In Resend, click **API Keys** → **+ Create API key**.
2. Name: `ah-originals website`. Permission: **Sending access**. Domain: your domain. Click **Add**.
3. Copy the key (it starts with `re_`). Resend only shows it once.

> ⚠ Like the Supabase secret key, this key goes **only** in `.env.local` (and your hosting
> provider's environment settings). Never share it or put it anywhere else.

## 4. Fill in `.env.local`

Open `.env.local` in the project folder and fill in:

```
RESEND_API_KEY=re_xxxxxxxxxxxxxxxx
EMAIL_FROM=AH Originals <orders@ahoriginals.pk>
ORDER_NOTIFY_EMAIL=you@example.com
```

- `EMAIL_FROM` must use the domain you verified in step 2. The part before `@` can be anything (e.g. `orders`).
- `ORDER_NOTIFY_EMAIL` is where new-order alerts go. For several people, separate with commas: `you@example.com, partner@example.com`.
- Customers who reply to their confirmation email reach the email address in `data/site.ts` (`email`), or your `ORDER_NOTIFY_EMAIL` if that's empty.

Save, then restart the site (`npm run dev`).

## 5. Test

Place a test order with your own email address as the customer email. Within a minute you should get both emails.
Then cancel the test order in **Admin → Orders**.

If nothing arrives:

- Check your spam folder.
- In Resend, open **Emails**: each attempt is listed with its status and any error.
- In the terminal running `npm run dev`, look for a line starting with `Email "…" failed`.
- "You can only send testing emails to your own email address": the domain isn't verified yet (step 2), or `EMAIL_FROM` uses a different domain.

## Going live

Add `RESEND_API_KEY`, `EMAIL_FROM`, `ORDER_NOTIFY_EMAIL` and `SITE_URL` (your live address, e.g. `https://ahoriginals.pk`) to your hosting provider's **Environment Variables**. `SITE_URL` makes the **Track your order** and **Open in admin** buttons point to your live site.
