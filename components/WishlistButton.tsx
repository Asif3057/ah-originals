"use client";

import { useWishlist } from "./WishlistContext";
import { HeartIcon } from "./icons";

export default function WishlistButton({
  slug,
  name,
  className = "",
}: {
  slug: string;
  name: string;
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const saved = has(slug);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault(); // don't follow the card link
        toggle(slug);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={className}
    >
      <HeartIcon className="h-5 w-5" filled={saved} />
    </button>
  );
}
