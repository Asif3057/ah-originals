// Collections cut across categories ("Shop by collection" in the mega menu).
// Put a collection's slug in a product's `collections` list to include it.

export interface Collection {
  slug: string;
  name: string;
  description: string;
}

export const collections: Collection[] = [
  {
    slug: "essentials",
    name: "Essentials",
    description: "The everyday pieces you'll reach for again and again.",
  },
  {
    slug: "loungewear",
    name: "Loungewear",
    description: "Tracksuits, hoodies and joggers made for comfort.",
  },
  {
    slug: "activewear",
    name: "Activewear",
    description: "Tracksuits and joggers built to move.",
  },
  {
    slug: "denim-edit",
    name: "The Denim Edit",
    description: "Jeans in every fit, from slim to wide-leg.",
  },
];

export const getCollection = (slug: string) =>
  collections.find((c) => c.slug === slug);
