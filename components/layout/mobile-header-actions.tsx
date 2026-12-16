"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Menu, Search, X } from "lucide-react";

import { SiteHeaderAuth } from "@/components/layout/site-header-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type NavItem = {
  href: string;
  label: string;
};

type MobileHeaderActionsProps = {
  primaryLinks: NavItem[];
  secondaryLinks: NavItem[];
};

export function MobileHeaderActions({
  primaryLinks,
  secondaryLinks,
}: MobileHeaderActionsProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <div className="flex shrink-0 items-center gap-1 sm:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={searchOpen ? "Tutup pencarian" : "Buka pencarian"}
          aria-expanded={searchOpen}
          onClick={() => setSearchOpen((prev) => !prev)}
          className="size-10"
        >
          {searchOpen ? <X className="size-5" aria-hidden /> : <Search className="size-5" aria-hidden />}
        </Button>

        <SiteHeaderAuth />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Buka menu navigasi"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
          className="size-10"
        >
          <Menu className="size-5" aria-hidden />
        </Button>
      </div>

      {searchOpen ? (
        <div className="absolute inset-x-0 top-full z-50 border-b border-border/80 bg-background px-4 py-3 shadow-lg sm:hidden">
          <form action="/search" method="GET" className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              name="q"
              autoComplete="off"
              spellCheck={false}
              autoFocus
              placeholder="Search artists, releases, gigs..."
              className="h-10 rounded-none pl-9 text-sm"
              aria-label="Search artists, releases, and gigs"
            />
          </form>
        </div>
      ) : null}

      {menuOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-background sm:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Menu Navigasi"
            >
              <div className="flex items-center justify-between border-b border-border/70 px-4 py-3.5">
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center"
                  aria-label="Nawaknow Media Home"
                >
                  <Image
                    src="/images/nawaknow-logo-white.png"
                    alt="Nawaknow Media"
                    width={283}
                    height={30}
                    style={{ width: "auto" }}
                    className="h-7 object-contain"
                  />
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Tutup menu"
                  onClick={() => setMenuOpen(false)}
                  className="size-9"
                >
                  <X className="size-5" aria-hidden />
                </Button>
              </div>

              <nav className="flex-1 space-y-6 px-5 py-6" aria-label="Mobile Navigation">
                <ul className="space-y-4">
                  {primaryLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className="block font-heading text-xl font-bold tracking-wide text-foreground transition-colors hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="w-20 border-t border-border" />

                <ul className="space-y-3">
                  {secondaryLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className="block text-sm font-semibold tracking-wider text-muted-foreground transition-colors hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="border-t border-border/70 px-5 py-4 text-xs text-muted-foreground">
                Nawaknow Media — Indonesian Music &amp; Culture
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
