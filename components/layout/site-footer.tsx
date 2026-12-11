import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";

import { Separator } from "@/components/ui/separator";

const programLinks = [
  { href: "/categories/nawrelease", label: "NawRELEASE!" },
  { href: "/categories/pendar-panggung-lokal", label: "Pendar Panggung Lokal" },
  { href: "/categories/nawave", label: "NAWAVE" },
  { href: "/categories/nawloops", label: "NawLOOPS" },
  { href: "/categories/nawaknow-news", label: "NawaKNOW News" },
  { href: "/categories/festival-live", label: "Festival & Live" },
];

const companyLinks = [
  { href: "/about", label: "About Nawaknow" },
  { href: "/work-with-us", label: "Work With Us" },
  { href: "/advertise", label: "Advertise" },
  { href: "/press", label: "Press & Submissions" },
  { href: "/contact", label: "Contact" },
];

const legalLinks = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/cookie-notice", label: "Cookie Notice" },
  { href: "/terms-of-use", label: "Terms Of Use" },
  { href: "/cookie-settings", label: "Cookie Settings" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-2 border-primary bg-card/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-5 lg:col-span-5">
            <Link
              href="/"
              className="inline-block transition-opacity hover:opacity-90"
              aria-label="Nawaknow Media"
            >
              <Image
                src="/images/nawaknow-logo-white.png"
                alt="Nawaknow Media"
                width={264}
                height={28}
                style={{ width: "auto" }}
                className="h-7 object-contain"
              />
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Nawaknow, under the umbrella of{" "}
              <span className="font-medium text-foreground">
                PT. Danawa Dalu Kreasi
              </span>
              , is an online music media platform dedicated to the promotion and
              development of Indonesian musicians—introducing musical works and
              supporting the growth of the local music industry.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href="https://www.instagram.com/nawaknow/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                Instagram @nawaknow
                <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
              <a
                href="https://www.tiktok.com/@nawaknow"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                TikTok @nawaknow
                <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
              <a
                href="mailto:nawaknow.id@gmail.com"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <Mail className="size-3.5" aria-hidden />
                nawaknow.id@gmail.com
              </a>
            </div>
          </div>

          {/* Programs Column */}
          <div className="space-y-3 lg:col-span-3">
            <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
              Programs
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {programLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Partnership Column */}
          <div className="space-y-3 lg:col-span-2">
            <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
              Nawaknow
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Column */}
          <div className="space-y-3 lg:col-span-2">
            <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
              Legal
            </h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-center justify-between gap-3 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} Nawaknow Media — PT. Danawa Dalu Kreasi.
            All rights reserved.
          </p>
          <p className="font-medium uppercase tracking-wider text-muted-foreground/80">
            Indonesia Independent Music &amp; Culture Media
          </p>
        </div>
      </div>
    </footer>
  );
}
