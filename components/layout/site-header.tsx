import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";

import { SiteHeaderAuth } from "@/components/layout/site-header-auth";
import { Input } from "@/components/ui/input";

const programLinks = [
  { href: "/", label: "Home" },
  { href: "/categories/nawrelease", label: "NawRELEASE!" },
  { href: "/categories/pendar-panggung-lokal", label: "Pendar Panggung" },
  { href: "/categories/nawave", label: "NAWAVE" },
  { href: "/categories/nawloops", label: "NawLOOPS" },
  { href: "/categories/nawaknow-news", label: "News" },
  { href: "/work-with-us", label: "Work With Us" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      {/* Top Masthead */}
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center transition-opacity hover:opacity-90"
            aria-label="Nawaknow Media Home"
          >
            <Image
              src="/images/nawaknow-logo-white.png"
              alt="Nawaknow Media"
              width={283}
              height={30}
              style={{ width: "auto" }}
              className="h-7 object-contain sm:h-8"
              priority
            />
          </Link>
          <span className="hidden border-l border-border pl-4 text-xs font-medium uppercase tracking-widest text-muted-foreground lg:inline-block">
            Indonesian Music &amp; Culture
          </span>
        </div>

        <div className="flex w-full flex-col gap-3 sm:max-w-md sm:flex-row sm:items-center sm:justify-end">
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
          className="mx-auto flex max-w-7xl items-center gap-7 overflow-x-auto px-4 py-3.5"
          aria-label="Main"
        >
          {programLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="shrink-0 font-heading text-sm font-bold uppercase tracking-wide text-foreground/85 transition-colors hover:text-primary sm:text-base"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
