import Link from "next/link";
import { fillTokens } from "@/lib/content";

// One line of content-page text: fills {tokens}, turns [text](/path) into
// links and shows [[...]] as a highlighted "to fill in" marker.
export default function RichText({ text }: { text: string }) {
  const filled = fillTokens(text);
  const parts: React.ReactNode[] = [];
  const re = /\[\[([^\]]*)\]\]|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of filled.matchAll(re)) {
    if (m.index > last) parts.push(filled.slice(last, m.index));
    if (m[1] !== undefined) {
      parts.push(
        <mark key={m.index} className="bg-sand px-1 text-brown">
          <span className="sr-only">To be added: </span>
          {m[1]}
        </mark>,
      );
    } else {
      const [label, href] = [m[2], m[3]];
      parts.push(
        href.startsWith("/") ? (
          <Link key={m.index} href={href} className="text-ink underline underline-offset-2 hover:text-brown">
            {label}
          </Link>
        ) : (
          <a
            key={m.index}
            href={href}
            {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="text-ink underline underline-offset-2 hover:text-brown"
          >
            {label}
          </a>
        ),
      );
    }
    last = m.index + m[0].length;
  }
  if (last < filled.length) parts.push(filled.slice(last));
  return <>{parts}</>;
}
