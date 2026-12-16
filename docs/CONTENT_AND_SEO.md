# Your pages, and getting found on Google

## 1. Finish the draft pages

About, Contact, Shipping, Exchanges & Returns, Privacy and Terms are **drafts** written to match how the site works. Each one has highlighted places for your details and decisions.

1. Run this to see everything still to fill in:

   ```
   npm run check:content
   ```

2. Contact details go in **`data/site.ts`**: `whatsapp`, `email`, and under `business`: `legalName`, `address`, `hours`. They appear automatically on every page that mentions them.
3. Everything else is in **`data/pages.ts`**. Find the text between `[[` and `]]`, replace it (including the brackets) with your own words, and read the whole page to check it matches how you work.
4. Set `lastUpdated` on the Privacy and Terms pages to the date you finish them, e.g. `lastUpdated: "20 January 2027"`.
5. **Have the Privacy Policy and Terms checked by a lawyer** before launch.

While a page still has `[[...]]`, it shows the highlighted markers, is hidden from search engines and left out of the sitemap. Once it's complete, it's listed automatically.

Delivery charges on the Shipping page come from `data/shipping.ts`, the same rates the checkout uses. The free-delivery amount, delivery time and exchange days come from `data/site.ts`.

## 2. Set your website address

When the site is online, set `SITE_URL` to your address, e.g. `https://ahoriginals.pk` (no slash at the end), in your hosting provider's **Environment Variables** (and in `.env.local` if you like).
It's used for Google, share previews and the links in order emails. On Vercel the site falls back to the Vercel address if `SITE_URL` isn't set.

## 3. What's already done for search engines

- Every page has a title (e.g. "Men's Hoodies | AH Originals") and a description.
- **Sitemap**: `/sitemap.xml` lists every category, product and finished page, and updates itself as you add products.
- **robots.txt**: `/robots.txt` keeps the cart, checkout, account, search and admin pages out of search results.
- **Structured data**: products show price and stock to Google; the home page describes the store and its search.
- **Share images**: links shared on WhatsApp, Facebook, Instagram or X show a branded preview. Products show their photo, name and price; categories show a photo and description; everything else shows the AH Originals card.
- **Icon**: an "AH" icon for browser tabs and phone home screens.

## 4. Tell Google about your site (after launch)

1. Go to **https://search.google.com/search-console** and sign in with a Google account.
2. Click **Add property**. Choose **Domain**, type your domain (e.g. `ahoriginals.pk`) and click **Continue**.
3. Google shows a **TXT record**. Add it in your domain's DNS settings (where you bought the domain), then click **Verify**.
4. In the sidebar, click **Sitemaps**. Under "Add a new sitemap" type `sitemap.xml` and click **Submit**.

Google usually starts showing pages within a few days to a few weeks.

## 5. Check your share previews

After launch, paste a product link into a WhatsApp chat to yourself: you should see the product's photo, name and price.
Facebook's **Sharing Debugger** (https://developers.facebook.com/tools/debug/) shows the preview and can refresh it after you change a product.

Tip: upload product photos as **JPG or PNG** for the share previews. WebP photos work everywhere on the site, but share previews then use the plain AH Originals card.
