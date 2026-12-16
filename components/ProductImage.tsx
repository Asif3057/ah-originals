import Image from "next/image";
import type { ProductImageData } from "@/lib/types";

// One product photo at a 3:4 ratio. SVG placeholders skip image optimisation.
export default function ProductImage({
  image,
  priority = false,
  sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  className = "",
}: {
  image?: ProductImageData;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  return (
    <div className={`relative aspect-[3/4] w-full overflow-hidden bg-sand ${className}`}>
      {image && (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={image.src.endsWith(".svg")}
          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
      )}
    </div>
  );
}
