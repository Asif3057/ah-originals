import Link from "next/link";

export default function SectionHeading({
  title,
  link,
  children,
}: {
  title: string;
  link?: { label: string; href: string };
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h2 className="text-xl font-semibold md:text-2xl">{title}</h2>
      {children}
      {link && (
        <Link
          href={link.href}
          className="font-heading text-xs font-medium tracking-[0.2em] uppercase underline underline-offset-4 hover:text-brown"
        >
          {link.label}
        </Link>
      )}
    </div>
  );
}
