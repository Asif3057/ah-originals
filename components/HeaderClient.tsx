"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartContext";
import { useWishlist } from "./WishlistContext";
import {
  BagIcon,
  ChevronDownIcon,
  CloseIcon,
  HeartIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from "./icons";
import { externalProps, whatsappHref } from "@/data/site";

interface LinkItem {
  name: string;
  href: string;
}

export interface HeaderNavItem {
  label: string;
  href: string;
  sale?: boolean;
  mega?: {
    description: string;
    subcategories: LinkItem[];
    collections: LinkItem[];
  };
}

const navText =
  "font-heading text-xs font-medium tracking-[0.2em] uppercase";

export default function HeaderClient({ nav }: { nav: HeaderNavItem[] }) {
  const pathname = usePathname();
  const [megaOpen, setMegaOpen] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Close everything when the page changes
  useEffect(() => {
    setMegaOpen(null);
    setDrawerOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Escape closes any open menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMegaOpen(null);
        setDrawerOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Stop the page scrolling behind the mobile menu
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const activeMega = nav.find((n) => n.label === megaOpen && n.mega);

  return (
    <>
      <header
        className="sticky top-0 z-40 border-b border-black/5 bg-white"
        onMouseLeave={() => setMegaOpen(null)}
      >
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-3 md:px-8 lg:h-20">
          {/* Left: mobile buttons / desktop logo */}
          <div className="flex items-center">
            <button
              className="p-2 lg:hidden"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon />
            </button>
            <button
              className="p-2 lg:hidden"
              aria-label="Search"
              onClick={() => setSearchOpen((o) => !o)}
            >
              <SearchIcon />
            </button>
            <Logo className="hidden lg:block" />
          </div>

          {/* Centre: mobile logo / desktop menu */}
          <Logo className="lg:hidden" />
          <nav className="hidden lg:block" aria-label="Main">
            <ul className="flex gap-9">
              {nav.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onMouseEnter={() => setMegaOpen(item.mega ? item.label : null)}
                    onFocus={() => setMegaOpen(item.mega ? item.label : null)}
                    aria-expanded={item.mega ? megaOpen === item.label : undefined}
                    aria-haspopup={item.mega ? "true" : undefined}
                    className={`relative block py-7 ${navText} ${
                      item.sale ? "text-sale" : "hover:text-brown"
                    } after:absolute after:inset-x-0 after:bottom-6 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform ${
                      megaOpen === item.label || pathname.startsWith(item.href)
                        ? "after:scale-x-100"
                        : ""
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Right: icons */}
          <HeaderIcons onSearch={() => setSearchOpen((o) => !o)} />
        </div>

        {/* Desktop mega menu */}
        {activeMega?.mega && (
          <div className="absolute inset-x-0 top-full hidden border-b border-black/5 bg-white shadow-[0_20px_40px_-30px_rgba(0,0,0,0.25)] lg:block">
            <div className="mx-auto grid max-w-7xl grid-cols-4 gap-10 px-8 py-12">
              <MegaColumn title={activeMega.label}>
                <MegaLink href={activeMega.href}>View all</MegaLink>
                {activeMega.mega.subcategories.map((s) => (
                  <MegaLink key={s.href} href={s.href}>
                    {s.name}
                  </MegaLink>
                ))}
              </MegaColumn>
              <MegaColumn title="Shop by collection">
                {activeMega.mega.collections.map((c) => (
                  <MegaLink key={c.href} href={c.href}>
                    {c.name}
                  </MegaLink>
                ))}
                <MegaLink href="/new-in">New In</MegaLink>
                <MegaLink href="/sale" sale>
                  Sale
                </MegaLink>
              </MegaColumn>
              <Link
                href={activeMega.href}
                className="col-span-2 flex flex-col justify-end bg-sand p-8 transition-opacity hover:opacity-90"
              >
                <p className="font-heading text-xl font-semibold tracking-[0.15em] uppercase">
                  Shop {activeMega.label}
                </p>
                <p className="mt-2 max-w-sm text-sm text-black/70">
                  {activeMega.mega.description}
                </p>
                <span className={`mt-6 ${navText} underline underline-offset-4`}>
                  Shop now
                </span>
              </Link>
            </div>
          </div>
        )}

        {/* Search bar */}
        {searchOpen && <SearchBar onClose={() => setSearchOpen(false)} />}
      </header>

      <MobileDrawer
        nav={nav}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}

function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`font-heading text-base font-semibold tracking-[0.25em] whitespace-nowrap uppercase md:text-lg lg:text-xl ${className}`}
    >
      AH Originals
    </Link>
  );
}

function HeaderIcons({ onSearch }: { onSearch: () => void }) {
  const { count: cartCount, openDrawer } = useCart();
  const { count: wishCount } = useWishlist();
  return (
    <div className="flex items-center justify-end">
      <button
        className="hidden p-2 lg:block"
        aria-label="Search"
        onClick={onSearch}
      >
        <SearchIcon />
      </button>
      <Link href="/account" className="hidden p-2 lg:block" aria-label="Account">
        <UserIcon />
      </Link>
      <Link
        href="/wishlist"
        className="relative p-2"
        aria-label={`Wishlist, ${wishCount} items`}
      >
        <HeartIcon />
        <Badge count={wishCount} />
      </Link>
      <button
        onClick={openDrawer}
        className="relative p-2"
        aria-label={`Cart, ${cartCount} items`}
      >
        <BagIcon />
        <Badge count={cartCount} />
      </button>
    </div>
  );
}

function Badge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="absolute top-0.5 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] leading-none font-medium text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function MegaColumn({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="font-heading text-xs font-semibold tracking-[0.2em] text-black/50 uppercase">
        {title}
      </p>
      <ul className="mt-5 space-y-3">{children}</ul>
    </div>
  );
}

function MegaLink({
  href,
  children,
  sale,
}: {
  href: string;
  children: React.ReactNode;
  sale?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        className={`text-sm ${sale ? "text-sale" : "hover:text-brown"}`}
      >
        {children}
      </Link>
    </li>
  );
}

function SearchBar({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <div className="border-t border-black/5 bg-white">
      <form
        role="search"
        className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <SearchIcon className="h-5 w-5 shrink-0 text-black/40" />
        <input
          autoFocus
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search products"
          aria-label="Search products"
          className="w-full bg-transparent py-2 text-base outline-none placeholder:text-black/40"
        />
        <button type="button" onClick={onClose} aria-label="Close search" className="p-1">
          <CloseIcon className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}

function MobileDrawer({
  nav,
  open,
  onClose,
}: {
  nav: HeaderNavItem[];
  open: boolean;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus();
    else setExpanded(null);
  }, [open]);

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none invisible"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-black/5 px-5">
          <span className="font-heading text-sm font-semibold tracking-[0.25em] uppercase">
            AH Originals
          </span>
          <button ref={closeRef} onClick={onClose} aria-label="Close menu" className="-mr-2 p-2">
            <CloseIcon />
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-5"
          aria-label="Mobile"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) onClose();
          }}
        >
          <ul>
            {nav.map((item) =>
              item.mega ? (
                <li key={item.label} className="border-b border-black/5">
                  <button
                    className={`flex w-full items-center justify-between py-5 ${navText} text-sm`}
                    aria-expanded={expanded === item.label}
                    onClick={() =>
                      setExpanded(expanded === item.label ? null : item.label)
                    }
                  >
                    {item.label}
                    <ChevronDownIcon
                      className={`h-4 w-4 transition-transform ${
                        expanded === item.label ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {expanded === item.label && (
                    <div className="space-y-6 pb-6">
                      <ul className="space-y-3">
                        <DrawerLink href={item.href}>View all {item.label}</DrawerLink>
                        {item.mega.subcategories.map((s) => (
                          <DrawerLink key={s.href} href={s.href}>
                            {s.name}
                          </DrawerLink>
                        ))}
                      </ul>
                      {item.mega.collections.length > 0 && (
                        <div>
                          <p className="font-heading text-[10px] font-semibold tracking-[0.2em] text-black/50 uppercase">
                            Shop by collection
                          </p>
                          <ul className="mt-3 space-y-3">
                            {item.mega.collections.map((c) => (
                              <DrawerLink key={c.href} href={c.href}>
                                {c.name}
                              </DrawerLink>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              ) : (
                <li key={item.label} className="border-b border-black/5">
                  <Link
                    href={item.href}
                    className={`block py-5 ${navText} text-sm ${item.sale ? "text-sale" : ""}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ),
            )}
          </ul>

          <ul className="space-y-4 py-8 text-sm text-black/70">
            <li>
              <Link href="/account" className="flex items-center gap-3">
                <UserIcon /> Account
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="flex items-center gap-3">
                <HeartIcon /> Wishlist
              </Link>
            </li>
            <li>
              <Link href="/track-order" className="block pl-8">
                Track Order
              </Link>
            </li>
            <li>
              <a href={whatsappHref()} {...externalProps(whatsappHref())} className="block pl-8">
                Chat on WhatsApp
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}

function DrawerLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="block text-sm text-black/80">
        {children}
      </Link>
    </li>
  );
}
