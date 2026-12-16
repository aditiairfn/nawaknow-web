import Image from "next/image";
import Link from "next/link";
import { Mail } from "lucide-react";

import { FooterSubscribeForm } from "@/components/layout/footer-subscribe-form";
import { SiteHeaderAuth } from "@/components/layout/site-header-auth";
import { Separator } from "@/components/ui/separator";

const editorialLinks = [
  { href: "/categories/releases", label: "Releases" },
  { href: "/categories/gigs", label: "Gigs" },
  { href: "/categories/news", label: "News" },
  { href: "/press", label: "Kirim Rilisan / Press" },
  { href: "/work-with-us", label: "Kolaborasi" },
];

const infoLegalLinks = [
  { href: "/about", label: "Tentang" },
  { href: "/advertise", label: "Iklan" },
  { href: "/contact", label: "Kontak" },
  { href: "/privacy-policy", label: "Kebijakan Privasi" },
  { href: "/terms-of-use", label: "Ketentuan Layanan" },
  { href: "/cookie-notice", label: "Cookie" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card/50">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:py-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-4 lg:pr-4">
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
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Nawaknow, di bawah naungan{" "}
              <span className="font-medium text-foreground">
                PT. Danawa Dalu Kreasi
              </span>
              , adalah media musik &amp; kultur independen Indonesia yang mendukung musisi lokal dan panggung live.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="https://www.instagram.com/nawaknow/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram @nawaknow"
                title="Instagram @nawaknow"
                className="inline-flex size-9 items-center justify-center border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://www.tiktok.com/@nawaknow"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok @nawaknow"
                title="TikTok @nawaknow"
                className="inline-flex size-9 items-center justify-center border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06Z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@nawaknow_id"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube @nawaknow"
                title="YouTube @nawaknow"
                className="inline-flex size-9 items-center justify-center border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81ZM9.54 15.57V8.43L15.82 12l-6.28 3.57Z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/people/Nawaknow/61576604425540/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook Nawaknow"
                title="Facebook Nawaknow"
                className="inline-flex size-9 items-center justify-center border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0Z" />
                </svg>
              </a>
              <a
                href="mailto:nawaknow.id@gmail.com"
                aria-label="Email nawaknow.id@gmail.com"
                title="Email nawaknow.id@gmail.com"
                className="inline-flex size-9 items-center justify-center border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <Mail className="size-4" aria-hidden />
              </a>
            </div>
          </div>

          {/* 2 Balanced Link Columns */}
          <div className="order-3 grid grid-cols-2 gap-8 lg:order-2 lg:col-span-4">
            <div className="space-y-3">
              <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
                Editorial
              </h2>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {editorialLinks.map((link) => (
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

            <div className="space-y-3">
              <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
                Info &amp; Legal
              </h2>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {infoLegalLinks.map((link) => (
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

          {/* Newsletter Column */}
          <div className="order-2 lg:order-3 lg:col-span-4">
            <FooterSubscribeForm />
          </div>
        </div>

        <Separator className="my-6 sm:my-8" />

        <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} Nawaknow Media — PT. Danawa Dalu Kreasi.
          </p>
          <div className="flex items-center gap-3">
            <p className="font-medium uppercase tracking-wider text-muted-foreground">
              Media Musik &amp; Kultur Independen
            </p>
            <span aria-hidden>·</span>
            <SiteHeaderAuth variant="footer" />
          </div>
        </div>
      </div>
    </footer>
  );
}
