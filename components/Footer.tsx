import Link from "next/link";
import { mainNav } from "@/lib/navigation";
import { pagesInGroup } from "@/data/pages";
import { externalProps, site, whatsappHref } from "@/data/site";
import NewsletterForm from "./NewsletterForm";
import Logo from "./Logo";
import {
  FacebookIcon,
  InstagramIcon,
  MailIcon,
  TikTokIcon,
  WhatsAppIcon,
  YouTubeIcon,
} from "./icons";

const heading =
  "font-heading text-xs font-semibold tracking-[0.2em] uppercase";

const socials = [
  { key: "instagram", label: "Instagram", Icon: InstagramIcon },
  { key: "facebook", label: "Facebook", Icon: FacebookIcon },
  { key: "tiktok", label: "TikTok", Icon: TikTokIcon },
  { key: "youtube", label: "YouTube", Icon: YouTubeIcon },
] as const;

export default async function Footer() {
  const shopLinks = (await mainNav()).map((n) => ({ name: n.label, href: n.href }));
  const helpLinks = [
    { name: "Track Order", href: "/track-order" },
    ...pagesInGroup("help").map((p) => ({ name: p.title, href: `/pages/${p.slug}` })),
  ];
  const companyLinks = pagesInGroup("company").map((p) => ({
    name: p.title.replace(" Policy", "").replace(" & Conditions", ""),
    href: `/pages/${p.slug}`,
  }));
  const wa = whatsappHref();

  return (
    <footer className="mt-24 bg-sand">
      {/* Sand is a light background, so the black logo (the white one would barely show) */}
      <div className="mx-auto max-w-7xl px-5 pt-14 md:px-8 lg:pt-16">
        <Link href="/" aria-label="AH Originals home" className="inline-block">
          <Logo className="h-10" />
        </Link>
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-12 px-5 pt-10 pb-16 md:px-8 lg:grid-cols-[1fr_1fr_1fr_1.4fr] lg:gap-12 lg:pt-12 lg:pb-20">
        <LinkColumn title="Shop" links={shopLinks} />
        <LinkColumn title="Help" links={helpLinks} />
        <LinkColumn title="AH Originals" links={companyLinks} />

        <div className="col-span-2 lg:col-span-1">
          <p className={heading}>Stay in touch</p>
          <p className="mt-5 text-sm leading-relaxed text-black/70">
            New arrivals, restocks and offers, straight to your inbox.
          </p>
          <div className="mt-5">
            <NewsletterForm />
          </div>

          <ul className="mt-8 space-y-3 text-sm">
            <li>
              <a href={wa} {...externalProps(wa)} className="flex items-center gap-3 hover:text-brown">
                <WhatsAppIcon className="h-5 w-5" />
                {site.whatsapp ? `+${site.whatsapp}` : "Chat on WhatsApp"}
              </a>
            </li>
            {site.email && (
              <li>
                <a href={`mailto:${site.email}`} className="flex items-center gap-3 hover:text-brown">
                  <MailIcon />
                  {site.email}
                </a>
              </li>
            )}
          </ul>

          <ul className="mt-8 flex gap-2">
            {socials.map(({ key, label, Icon }) => {
              const url = site.social[key];
              return (
                <li key={key}>
                  <a
                    href={url || "#"}
                    {...externalProps(url)}
                    aria-label={label}
                    className="-ml-2 flex h-10 w-10 items-center justify-center hover:text-brown"
                  >
                    <Icon />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="border-t border-black/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-xs text-black/50 md:flex-row md:justify-between md:px-8">
          <p>© {new Date().getFullYear()} AH Originals. All rights reserved.</p>
          <p>Cash on Delivery all over Pakistan</p>
        </div>
      </div>
    </footer>
  );
}

function LinkColumn({
  title,
  links,
}: {
  title: string;
  links: { name: string; href: string }[];
}) {
  return (
    <div>
      <p className={heading}>{title}</p>
      <ul className="mt-5 space-y-3 text-sm text-black/70">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-ink">
              {l.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
