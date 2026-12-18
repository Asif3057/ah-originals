import Image from "next/image";

// The AH Originals logo (files in /public). Use "black" on light backgrounds
// (white, sand) and "white" on dark ones (ink). Set the height with a class,
// e.g. "h-8 lg:h-10"; the width follows the logo's proportions.
const SRC = { black: "/logo-black.png", white: "/logo-white.png" } as const;

export default function Logo({
  variant = "black",
  className = "h-8",
  priority = false,
}: {
  variant?: keyof typeof SRC;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={SRC[variant]}
      alt="AH Originals"
      // Display size hint (logo is 1067 × 528); keeps the download small
      width={162}
      height={80}
      priority={priority}
      className={`w-auto ${className}`}
    />
  );
}
