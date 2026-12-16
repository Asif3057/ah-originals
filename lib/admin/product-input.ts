// The product form's data, shared by the admin form (browser) and the
// saveProduct action (server), which validates every field again.

export interface ColourInput {
  name: string;
  hex: string;
  previousName?: string; // the saved name, when editing: lets photos follow a rename
}

export interface VariantInput {
  colour: string;
  previousColour?: string;
  size: string;
  stock: number;
  original?: number; // stock when the form was opened (see admin_save_product)
}

export interface ProductInput {
  id?: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  type: string;
  gender: string;
  fit: string;
  price: string;
  salePrice: string;
  sizeSystem: string;
  colours: ColourInput[];
  variants: VariantInput[];
  details: string; // one per line
  fabric: string;
  care: string; // one per line
  collections: string[];
  completeTheLook: string; // product URL names, comma separated
  isNew: boolean;
  published: boolean;
  bestSellerRank: string;
}

export type ProductErrors = Partial<Record<keyof ProductInput | "form", string>>;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const HEX_RE = /^#[0-9a-fA-F]{6}$/;
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024; // matches the product-images bucket limit
