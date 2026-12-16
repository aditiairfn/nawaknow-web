import Image from "next/image";
import Link from "next/link";

import { HeaderSearch } from "@/components/layout/header-search";
import { MobileHeaderActions } from "@/components/layout/mobile-header-actions";

const programLinks = [
  { href: "/", label: "Beranda" },
  { href: "/categories/releases", label: "Releases" },
  { href: "/categories/gigs", label: "Gigs" },
  { href: "/categories/news", label: "News" },
];

const editorialLinks = [
  { href: "/work-with-us", label: "Kolaborasi" },
  { href: "/advertise", label: "Iklan" },
  { href: "/press", label: "Kirim Rilisan / Press" },
  { href: "/about", label: "Tentang" },
  { href: "/contact", label: "Kontak" },
];

const desktopBarLinks = [
  ...programLinks,
  { href: "/work-with-us", label: "Kolaborasi" },
  { href: "/about", label: "Tentang" },
];

export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        {/* Top Masthead (Sticky) */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:py-3">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href="/"
              className="flex min-h-[36px] items-center transition-opacity hover:opacity-90"
              aria-label="Nawaknow Media Beranda"
            >
              <Image
                src="/images/nawaknow-logo-white.png"
                alt="Nawaknow Media"
                width={283}
                height={30}
                style={{ width: "auto" }}
                className="h-5 object-contain sm:h-7"
              />
            </Link>
          </div>

          {/* Mobile: Search toggle + Account + Hamburger Menu */}
          <MobileHeaderActions
            primaryLinks={programLinks}
            secondaryLinks={editorialLinks}
          />

          {/* Desktop: Full Search */}
          <div className="hidden w-full max-w-md items-center justify-end gap-2.5 sm:flex">
            <HeaderSearch />
          </div>
        </div>
      </header>

      {/* Editorial Navigation Bar (Non-sticky to keep scrolled viewport slim) */}
      <div className="border-b border-border/70 bg-muted/25">
        <nav
          className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-7"
          aria-label="Navigasi utama"
        >
          {programLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-[42px] shrink-0 items-center font-heading text-sm font-bold tracking-wide text-foreground/90 transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
          {desktopBarLinks.slice(programLinks.length).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hidden min-h-[42px] shrink-0 items-center font-heading text-sm font-bold tracking-wide text-foreground/85 transition-colors hover:text-primary sm:inline-flex"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
