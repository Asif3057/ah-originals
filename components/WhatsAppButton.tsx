import { externalProps, whatsappHref } from "@/data/site";
import { WhatsAppIcon } from "./icons";

// Floating button, bottom-right on every page.
export default function WhatsAppButton() {
  const href = whatsappHref();
  return (
    <a
      href={href}
      {...externalProps(href)}
      aria-label="Chat with us on WhatsApp"
      className="fixed right-4 bottom-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white shadow-lg transition-colors hover:bg-brown md:right-6 md:bottom-6"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
