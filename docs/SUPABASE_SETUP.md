# Connecting AH Originals to Supabase

This takes about 15 minutes. You'll create a free Supabase project, set up the
database with one copy-paste, put two keys in a private file, and load the
sample products.

Until you do this, the site still runs using the sample products in
`data/products.ts`, but **orders can't be placed** and the admin panel shows a
"Connect Supabase" message.

---

## 1. Create the project

1. Go to **https://supabase.com** and click **Sign in** (or **Start your project** to create an account).
2. On the dashboard, click **New project**.
3. Fill in:
   - **Organization**: your organization (create one if asked, e.g. "AH Originals").
   - **Project name**: `ah-originals`
   - **Database password**: click **Generate a password**, then save it in your password manager. (The website doesn't use it, but you'll need it if you ever connect other tools.)
   - **Region**: choose the closest to Pakistan, e.g. **South Asia (Mumbai)**.
   - If you see **Security options**, leave **Enable Data API** switched **on**.
4. Click **Create new project** and wait 1–2 minutes until it says the project is ready.

## 2. Create the tables (one copy-paste)

1. In the left sidebar, click **SQL Editor**.
2. Click **+ New query** (sometimes shown as **New SQL snippet**).
3. On your computer, open the file `supabase/schema.sql` from this project, select everything (Ctrl+A), copy (Ctrl+C).
4. Paste it into the Supabase editor (Ctrl+V).
5. Click **Run** (bottom right, or press Ctrl+Enter).
   - If a box warns about a **destructive operation**, click **Run this query**. (It refers to the security lines that *remove* public access, which is what we want.)
6. You should see **Success. No rows returned**.

Check it worked:

- Click **Table Editor** in the sidebar: you should see `categories`, `subcategories`, `products`, `product_variants`, `product_images`, `orders` and `order_items`.
- Click **Storage**: you should see two buckets, **product-images** (marked Public) and **payment-screenshots** (private).

It's safe to run `schema.sql` again later (for example after an update to the site); it won't delete anything.

## 3. Copy your project URL

1. Click the **gear icon (Project Settings)** at the bottom of the sidebar.
2. Click **Data API** (or **API**).
3. Copy the **Project URL**. It looks like `https://abcdefghijklm.supabase.co`.

## 4. Copy your secret key

1. Still in **Project Settings**, click **API Keys**.
2. Find **Secret keys**. Click the copy icon next to the key (it starts with `sb_secret_`).
   - If there's no secret key, click **+ Add new secret key**, name it `website`, and create it.
   - Older projects show **Legacy API keys** instead: use the **service_role** key (click **Reveal**, then copy).

> ⚠ The secret key can read and change everything, including customer
> details. Only put it in `.env.local`. Never paste it into a chat, an email,
> GitHub, or any file other than `.env.local`. **Don't** use the
> "publishable" or "anon" key: the site needs the secret one, and only ever
> uses it on the server.

## 5. Put the keys in `.env.local`

1. In the project folder (`C:\Users\DELL\AH-ORIGINALS`), open the file **`.env.local`** in a text editor (VS Code or Notepad). It's already there; if not, copy `.env.local.example` and rename the copy to `.env.local`.
2. Fill in the two lines:

   ```
   SUPABASE_URL=https://abcdefghijklm.supabase.co
   SUPABASE_SECRET_KEY=sb_secret_xxxxxxxxxxxxxxxx
   ```

   No spaces around `=`, and no quotes.
3. Save the file.

`.env.local` is private: it's listed in `.gitignore`, so it is never uploaded to GitHub.

## 6. Choose your admin password

In the same `.env.local` file:

```
ADMIN_PASSWORD=choose-a-long-password-here
```

- At least 10 characters; longer is better (for example four random words).
- `ADMIN_SESSION_SECRET` is already filled in with a random value. Leave it. (If it's empty, generate one: in a terminal run
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste the result.)
- Changing either value later signs everyone out of the admin panel.

Save the file.

## 7. Load the sample products

In a terminal in the project folder, run:

```
npm run seed
```

You should see something like:

```
Categories: 5 checked
Products: 24 added, 0 already there
```

It's safe to run again: existing categories and products are never overwritten.
(Skip this step if you'd rather start with an empty shop and add your own products.)

## 8. Restart the site

Stop the site (Ctrl+C in its terminal) and start it again:

```
npm run dev
```

The site now reads products from Supabase. Open:

- **http://localhost:3000**: the shop
- **http://localhost:3000/admin**: the admin panel (sign in with your `ADMIN_PASSWORD`)

Place a test order (Cash on Delivery) to check everything: it should appear
under **Admin → Orders**, and the stock for that size goes down by one. Set it
to **Cancelled** afterwards and the stock goes back.

---

## Using the admin panel

| Task | Where |
|---|---|
| Add a product | **Products → + Add product**. Save it, then add photos for each colour. |
| Edit price, stock, colours | **Products** → click the product → change → **Save changes** |
| Sizes | Choose the **Size system** (Adult, Kids by age, Shoes EU, One size); the stock grid shows its sizes |
| Stock | One box per colour and size. Orders reduce it automatically; cancelling an order puts it back |
| Photos | First photo = main photo, second = shown on hover. Use ← → to reorder. JPG/PNG/WebP up to 8 MB, portrait 3:4 looks best |
| Hide a product | Untick **Visible in the shop** (keeps it as a draft) |
| Turn on Footwear | **Categories → Footwear → Switch on**. Add products to it first, or its page will be empty |
| New category | **Categories → Add a category** (starts switched off), add its types, add products, then switch it on |
| Orders | **Orders**: filter by status, search by order number, name or mobile; change status in the list or on the order page |
| Bank/JazzCash/Easypaisa payments | Open the order to see the payment screenshot (a private link that works for 10 minutes). Check the money arrived before confirming |

## Going live (hosting)

When you put the site online (e.g. on Vercel), add the same four values
(`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`,
`ADMIN_SESSION_SECRET`) in the hosting provider's **Environment Variables**
settings, not in a file. Use a different, long admin password for the live site.

## Troubleshooting

- **"Connect Supabase" still shows in the admin panel**: check both lines in `.env.local` are filled in and saved, then restart `npm run dev`.
- **"Could not find the table 'public.categories' in the schema cache"**: step 2 didn't run, or the Data API is off. Run `schema.sql` again; then in **Project Settings → Data API** make sure the Data API is enabled and `public` is in **Exposed schemas**.
- **"Invalid API key"**: you copied the publishable/anon key, or the key is incomplete. Copy the **secret** key again (step 4).
- **Photos don't upload**: in **Storage**, check the `product-images` bucket exists and is Public. Run `schema.sql` again if it's missing.
- **Wrong admin password too many times**: sign-in is blocked for 15 minutes for that connection (or restart `npm run dev`).
