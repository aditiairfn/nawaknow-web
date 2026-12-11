import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";

import { MobileHeaderActions } from "@/components/layout/mobile-header-actions";
import { SiteHeaderAuth } from "@/components/layout/site-header-auth";
import { Input } from "@/components/ui/input";

const programLinks = [
  { href: "/", label: "Home" },
  { href: "/categories/releases", label: "Releases" },
  { href: "/categories/gigs", label: "Gigs" },
  { href: "/categories/news", label: "News" },
];

const editorialLinks = [
  { href: "/work-with-us", label: "Work With Us" },
  { href: "/advertise", label: "Advertise" },
  { href: "/press", label: "Press & Submissions" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const desktopBarLinks = [
  ...programLinks,
  { href: "/work-with-us", label: "Work With Us" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      {/* Top Masthead */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:py-4">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href="/"
            className="flex min-h-[40px] items-center transition-opacity hover:opacity-90"
            aria-label="Nawaknow Media Home"
          >
            <Image
              src="/images/nawaknow-logo-white.png"
              alt="Nawaknow Media"
              width={283}
              height={30}
              style={{ width: "auto" }}
              className="h-5 object-contain sm:h-8"
              priority
            />
          </Link>
          <span className="hidden border-l border-border pl-4 text-xs font-medium uppercase tracking-widest text-muted-foreground lg:inline-block">
            Indonesian Music &amp; Culture
          </span>
        </div>

        {/* Mobile: Search toggle + Account + Hamburger Menu */}
        <MobileHeaderActions
          primaryLinks={programLinks}
          secondaryLinks={editorialLinks}
        />

        {/* Desktop: Full Search + Account */}
        <div className="hidden w-full max-w-md items-center justify-end gap-2.5 sm:flex">
          <form action="/search" method="GET" className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              name="q"
              placeholder="Search artists, releases, gigs..."
              className="h-10 pl-9 text-sm"
              aria-label="Search artists, releases, and gigs"
            />
          </form>
          <SiteHeaderAuth />
        </div>
      </div>

      {/* Editorial Navigation Bar */}
      <div className="border-t border-border/60 bg-muted/25">
        <nav
          className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-7"
          aria-label="Main"
        >
          {programLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-[44px] shrink-0 items-center font-heading text-sm font-bold tracking-wide text-foreground/90 transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
          {desktopBarLinks.slice(programLinks.length).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hidden min-h-[44px] shrink-0 items-center font-heading text-sm font-bold tracking-wide text-foreground/85 transition-colors hover:text-primary sm:inline-flex"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
