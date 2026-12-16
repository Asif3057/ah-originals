// Home page content. Edit text, links and images here; the page layout
// reads everything from this file. Images under /home/placeholders/ are
// generated placeholders: replace `src` with your own campaign photos.

export interface HomeImage {
  src: string;
  alt: string;
}

export interface HeroSlide {
  eyebrow: string;
  title: string;
  text: string;
  cta: { label: string; href: string };
  image: HomeImage;
}

export interface Tile {
  label: string;
  href: string;
  image: HomeImage;
  sale?: boolean; // label shown in sale red
}

export interface SplitPanel {
  title: string;
  text: string;
  cta: { label: string; href: string };
  image: HomeImage;
}

export const home = {
  hero: [
    {
      eyebrow: "New season",
      title: "Tracksuits, made to move",
      text: "Soft fleece and smooth jersey sets for men, women and kids.",
      cta: { label: "Shop Now", href: "/shop/tracksuits" },
      image: { src: "/home/placeholders/hero-tracksuits.svg", alt: "Two tracksuits in navy and black" },
    },
    {
      eyebrow: "Everyday layers",
      title: "Hoodie weather",
      text: "Midweight to heavyweight, in regular and oversized fits.",
      cta: { label: "Shop Now", href: "/shop/hoodies" },
      image: { src: "/home/placeholders/hero-hoodies.svg", alt: "Three hoodies in charcoal, off-white and olive" },
    },
    {
      eyebrow: "Ages 2 to 14",
      title: "Kids sets for every day",
      text: "Easy, matching sets built for play.",
      cta: { label: "Shop Now", href: "/kids" },
      image: { src: "/home/placeholders/hero-kids.svg", alt: "Two kids' sets in navy and dusty pink" },
    },
  ] satisfies HeroSlide[],

  categoryTiles: [
    { label: "Men", href: "/men", image: { src: "/products/placeholders/classic-pullover-hoodie-black-front.svg", alt: "Men" } },
    { label: "Women", href: "/women", image: { src: "/products/placeholders/linen-blend-midi-dress-sand-front.svg", alt: "Women" } },
    { label: "Kids", href: "/kids", image: { src: "/products/placeholders/kids-fleece-tracksuit-set-navy-front.svg", alt: "Kids" } },
    { label: "Tracksuits", href: "/shop/tracksuits", image: { src: "/products/placeholders/essential-fleece-tracksuit-grey-marl-front.svg", alt: "Tracksuits" } },
    { label: "Activewear", href: "/collections/activewear", image: { src: "/products/placeholders/cuffed-fleece-joggers-black-front.svg", alt: "Activewear" } },
    { label: "Sale", href: "/sale", sale: true, image: { src: "/products/placeholders/straight-fit-jeans-light-wash-front.svg", alt: "Sale" } },
  ] satisfies Tile[],

  // Category slugs, in tab order, for the New Arrivals row
  newArrivalTabs: ["women", "men", "kids"],

  splitBanner: [
    {
      title: "Tracksuits",
      text: "Matching sets for training, travel and everything between.",
      cta: { label: "Shop Tracksuits", href: "/shop/tracksuits" },
      image: { src: "/home/placeholders/split-tracksuits.svg", alt: "A black tracksuit" },
    },
    {
      title: "Hoodies",
      text: "Our most-worn layer, in every fit.",
      cta: { label: "Shop Hoodies", href: "/shop/hoodies" },
      image: { src: "/home/placeholders/split-hoodies.svg", alt: "A brown hoodie" },
    },
  ] satisfies SplitPanel[],

  // The headline percentage is calculated from real sale prices.
  saleBanner: {
    text: "Selected styles across Men, Women and Kids. While stocks last.",
    cta: { label: "Shop Sale", href: "/sale" },
  },

  shopTheLook: {
    title: "Shop the Look",
    text: "The weekend uniform: an easy hoodie, slim denim and a clean white tee underneath.",
    image: { src: "/home/placeholders/look-weekend.svg", alt: "Outfit: black hoodie with indigo jeans" },
    products: ["classic-pullover-hoodie", "slim-stretch-jeans", "essential-crew-t-shirt"],
  },
};
