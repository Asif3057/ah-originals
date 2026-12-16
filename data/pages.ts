// Content pages, served at /pages/<slug> and linked from the footer.
//
// DRAFTS: the About, Contact, Shipping, Exchanges & Returns, Privacy and
// Terms pages are starting drafts written to match how this site works.
// Read every line and change anything that isn't how you run AH Originals.
// Have the Privacy Policy and Terms checked by a lawyer before launch.
//
// Writing rules:
//   [[...]]        something for you to write or decide. Shown highlighted on
//                  the page. While a page has any, it's hidden from search
//                  engines and left out of the sitemap.
//   {email} etc.   filled in from data/site.ts (see TOKENS in
//                  lib/content.ts). If that setting is empty, a [[...]]
//                  marker shows instead.
//   [text](/path)  a link.
// Blocks: a plain string is a paragraph; { heading }, { list } and
// { shippingRates: true } (a table built from data/shipping.ts).

export type Block = string | { heading: string } | { list: string[] } | { shippingRates: true };

export interface InfoPage {
  slug: string;
  title: string;
  description: string; // for search results and share previews
  group: "help" | "company";
  body: Block[];
  showSizeGuide?: boolean; // renders the size tables from data/sizeCharts.ts
  lastUpdated?: string; // shown at the top of legal pages, e.g. "15 December 2026"
}

export const pages: InfoPage[] = [
  // ---------- Help ----------
  {
    slug: "shipping",
    title: "Shipping",
    description: "Delivery charges, delivery times and payment options for AH Originals orders across Pakistan.",
    group: "help",
    body: [
      "We deliver all over Pakistan, with Cash on Delivery available on every order.",
      { heading: "Delivery charges" },
      "Delivery is free on orders of {freeDelivery} or more. Below that, the charge depends on your city:",
      { shippingRates: true },
      "You'll see the exact delivery charge at checkout before you place your order.",
      { heading: "Delivery times" },
      "Orders usually arrive within {deliveryTime} after we confirm them. Remote areas can take a little longer.",
      "[[Any order cut-off time, e.g. 'Orders confirmed before 2pm are sent the same day', and a note about delays around Eid and public holidays.]]",
      { heading: "Confirming your order" },
      "[[How you confirm orders before sending them, e.g. 'We'll call or WhatsApp you to confirm your order before dispatch. If we can't reach you after two tries, we may cancel it.']]",
      { heading: "Paying" },
      {
        list: [
          "Cash on Delivery: pay the courier in cash when your parcel arrives. Please keep the exact amount ready.",
          "Bank transfer, JazzCash or Easypaisa: pay before you order and upload a screenshot at checkout. We check the payment before sending your order.",
        ],
      },
      { heading: "Tracking your order" },
      "Check your order any time on the [Track Order](/track-order) page with your order number and mobile number. Once it ships, you'll see the courier and tracking number there.",
      "[[The courier company or companies you use.]]",
    ],
  },
  {
    slug: "exchanges-returns",
    title: "Exchanges & Returns",
    description: "How to exchange an AH Originals item within 7 days of delivery, and what to do if something isn't right.",
    group: "help",
    body: [
      "Not the right size or colour? You can exchange an item within {exchangeDays} days of delivery.",
      { heading: "What can be exchanged" },
      {
        list: [
          "Items must be unworn, unwashed and in their original condition, with all tags attached.",
          "You can exchange for a different size or colour of the same item, or [[for a different item, paying any difference in price? Decide and edit.]]",
          "[[Items that can't be exchanged, e.g. 'Sale items are exchange only for size' or 'Items marked Final Sale'.]]",
        ],
      },
      { heading: "How to exchange" },
      {
        list: [
          "Message us on WhatsApp ({whatsapp}) or email ({email}) within {exchangeDays} days of delivery, with your order number and what you'd like instead.",
          "[[How the item reaches you: e.g. 'Send it to our address below' or 'Our courier collects it from you'.]]",
          "Once we've received and checked the item, we send your replacement [[within X working days]].",
        ],
      },
      { heading: "Delivery charges for exchanges" },
      "[[Who pays delivery for an exchange, e.g. 'Free if we sent the wrong or a faulty item; otherwise Rs. X each way.']]",
      { heading: "Wrong, damaged or faulty items" },
      "If your parcel arrives damaged, an item is faulty, or it isn't what you ordered, contact us within [[48 hours]] of delivery with your order number and photos. We'll put it right at no cost to you.",
      { heading: "Refunds" },
      "[[Whether you offer refunds or exchanges only. If refunds: when they apply, how they're paid (bank transfer, JazzCash or Easypaisa) and how long they take.]]",
      { heading: "Cancelling an order" },
      "You can cancel an order before it ships by contacting us with your order number. If you paid in advance, [[how and when you refund it]].",
    ],
  },
  {
    slug: "size-guide",
    title: "Size Guide",
    description: "Size charts for AH Originals adult, kids and footwear sizes, with body measurements in centimetres.",
    group: "help",
    body: [
      "Find your size using the body measurements below. Each product page also has a Size Guide button that opens the right chart for that item.",
      "[[Sample measurements: replace with AH Originals' own measured values in data/sizeCharts.ts.]]",
    ],
    showSizeGuide: true,
  },
  {
    slug: "faqs",
    title: "FAQs",
    description: "Answers to common questions about ordering, delivery, payment and exchanges at AH Originals.",
    group: "help",
    body: ["[[Frequently asked questions and answers.]]"],
  },

  // ---------- Company ----------
  {
    slug: "about",
    title: "About",
    description: "AH Originals makes clean, minimal clothing for men, women and kids, designed in Pakistan.",
    group: "company",
    body: [
      "AH Originals makes clean, considered clothing for men, women and kids, designed in Pakistan.",
      "[[Your story: how and when AH Originals started, who is behind it, and what you care about. Two or three short paragraphs.]]",
      { heading: "What we make" },
      "Everyday essentials: tracksuits, hoodies, t-shirts, jeans and joggers, in simple shapes and soft fabrics, made to be worn again and again.",
      "[[Where your clothes are made, and anything about fabrics, quality or the people who make them that you'd like customers to know.]]",
      { heading: "Shopping with us" },
      {
        list: [
          "Cash on Delivery all over Pakistan",
          "Free delivery on orders of {freeDelivery} or more",
          "Easy {exchangeDays}-day exchange",
        ],
      },
      "Questions? [Get in touch](/pages/contact). We're happy to help.",
    ],
  },
  {
    slug: "contact",
    title: "Contact",
    description: "Contact AH Originals on WhatsApp or email for help with orders, sizing and exchanges.",
    group: "company",
    body: [
      "We're happy to help with orders, sizing and exchanges.",
      {
        list: [
          "WhatsApp: {whatsapp}",
          "Email: {email}",
          "Hours: {hours}",
          "Address: {address}",
        ],
      },
      "We usually reply within [[reply time, e.g. one working day]].",
      "Asking about an order? Please include your order number (it starts with AH-). You can also check its status on the [Track Order](/track-order) page.",
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    description: "How AH Originals collects, uses and protects your personal information.",
    group: "company",
    lastUpdated: "[[date]]",
    body: [
      "This policy explains what personal information {legalName} (\"AH Originals\", \"we\") collects when you use {siteUrl}, and how we use and protect it.",
      { heading: "What we collect" },
      {
        list: [
          "When you place an order: your name, mobile number, email address, delivery city, address and landmark, the items you buy and how you pay.",
          "If you pay by bank transfer, JazzCash or Easypaisa: the payment screenshot you upload.",
          "Your cart and wishlist are saved only in your own browser. They are not sent to us unless you place an order.",
          "[[If you start collecting newsletter sign-ups, or add analytics or advertising tools (e.g. Google Analytics, Meta Pixel), list them here.]]",
        ],
      },
      "We never ask for or store card numbers, or your bank or mobile wallet PIN.",
      { heading: "How we use it" },
      {
        list: [
          "To process, deliver and support your order, including exchanges and returns.",
          "To contact you about your order by phone, WhatsApp, SMS or email, including order confirmation emails.",
          "To check payments and prevent fraud.",
          "To keep the records we need for accounting and the law.",
        ],
      },
      "We don't sell your personal information.",
      { heading: "Who we share it with" },
      {
        list: [
          "Our courier [[courier name]], who receives your name, phone number and address to deliver your order.",
          "Companies that run our website for us: Supabase (database and file storage), [[your email service, e.g. Resend]] (order emails) and [[your website host, e.g. Vercel]]. They only process your information to provide their service to us.",
          "Government or law-enforcement authorities, where the law requires it.",
        ],
      },
      { heading: "How long we keep it" },
      "[[How long you keep order records (e.g. X years for accounting) and payment screenshots (e.g. X months after the order).]]",
      { heading: "How we protect it" },
      "Your details are stored in a private database that only our website's server can access. Payment screenshots are kept in private storage and can only be viewed by our team.",
      { heading: "Your choices" },
      "You can ask to see, correct or delete the personal information we hold about you by emailing {email}. We may need to keep some order records where the law requires it.",
      { heading: "Children" },
      "[[Minimum age to place an order, e.g. 'Orders must be placed by someone aged 18 or over.']]",
      { heading: "Changes to this policy" },
      "We may update this policy from time to time. The date at the top shows when it last changed.",
      { heading: "Contact" },
      "{legalName}, {address}. Email: {email}. WhatsApp: {whatsapp}.",
    ],
  },
  {
    slug: "terms",
    title: "Terms & Conditions",
    description: "The terms that apply when you shop with AH Originals.",
    group: "company",
    lastUpdated: "[[date]]",
    body: [
      "These terms apply when you browse or buy from {siteUrl}, run by {legalName} (\"AH Originals\", \"we\"). By placing an order you agree to them.",
      { heading: "Orders" },
      "Placing an order is an offer to buy. Your order is accepted when we confirm it [[how: e.g. by phone or WhatsApp]]. We may cancel an order, for example if an item is out of stock, a price was shown wrongly, or we can't reach you to confirm it. If you've already paid, we'll refund you in full.",
      { heading: "Prices and payment" },
      "Prices are in Pakistani Rupees (Rs.) and [[include all applicable taxes? Confirm with your accountant]]. Delivery charges are shown at checkout before you order. You can pay by Cash on Delivery, or by bank transfer, JazzCash or Easypaisa before we send your order.",
      { heading: "Delivery" },
      "We deliver within Pakistan only. Delivery times are estimates; see our [Shipping](/pages/shipping) page. [[What happens if a Cash on Delivery parcel is refused without reason, e.g. advance payment needed on future orders.]]",
      { heading: "Exchanges and returns" },
      "See our [Exchanges & Returns](/pages/exchanges-returns) page.",
      { heading: "Products" },
      "We try to show colours and details accurately, but colours can look slightly different on different screens. Our size charts are a guide; measurements can vary slightly between items.",
      { heading: "Our content" },
      "All photos, text, designs and the AH Originals name and logo belong to AH Originals and may not be copied or used without our written permission.",
      { heading: "Our responsibility" },
      "[[Limitation of liability: ask your lawyer for the right wording.]]",
      { heading: "Law" },
      "These terms are governed by the laws of Pakistan. [[The courts of your city, e.g. Lahore,]] have jurisdiction over any dispute.",
      { heading: "Contact" },
      "{legalName}, {address}. Email: {email}. WhatsApp: {whatsapp}.",
    ],
  },
];

export const getPage = (slug: string) => pages.find((p) => p.slug === slug);
export const pagesInGroup = (group: InfoPage["group"]) =>
  pages.filter((p) => p.group === group);
