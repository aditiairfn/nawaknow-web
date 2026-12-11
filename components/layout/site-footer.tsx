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
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-5">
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
                className="h-6 object-contain sm:h-7"
              />
            </Link>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Nawaknow, under the umbrella of{" "}
              <span className="font-medium text-foreground">
                PT. Danawa Dalu Kreasi
              </span>
              , is an independent Indonesian music &amp; culture media platform
              supporting local musicians and live stages.
            </p>
            <div className="flex flex-wrap gap-2 pt-0.5">
              <a
                href="https://www.instagram.com/nawaknow/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                IG @nawaknow
                <ArrowUpRight className="size-3" aria-hidden />
              </a>
              <a
                href="https://www.tiktok.com/@nawaknow"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                TikTok @nawaknow
                <ArrowUpRight className="size-3" aria-hidden />
              </a>
              <a
                href="mailto:nawaknow.id@gmail.com"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <Mail className="size-3" aria-hidden />
                Email
              </a>
            </div>
          </div>

          {/* Programs & Nawaknow: 2-column grid on mobile, separate columns on desktop */}
          <div className="grid grid-cols-2 gap-6 lg:contents">
            <div className="space-y-2.5 lg:col-span-3">
              <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
                Programs
              </h2>
              <ul className="space-y-2 text-xs text-muted-foreground sm:text-sm">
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

            <div className="space-y-2.5 lg:col-span-2">
              <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
                Nawaknow
              </h2>
              <ul className="space-y-2 text-xs text-muted-foreground sm:text-sm">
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
          </div>

          {/* Legal Column: inline wrap on mobile, column on desktop */}
          <div className="space-y-2.5 lg:col-span-2">
            <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
              Legal
            </h2>
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground lg:block lg:space-y-2 lg:text-sm">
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

        <Separator className="my-6 sm:my-8" />

        <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} Nawaknow Media — PT. Danawa Dalu Kreasi.
          </p>
          <p className="font-medium uppercase tracking-wider text-muted-foreground/80">
            Independent Music &amp; Culture Media
          </p>
        </div>
      </div>
    </footer>
  );
}
