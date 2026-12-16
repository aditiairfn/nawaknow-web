import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "Advertise | Nawaknow Media",
  description:
    "Penempatan iklan, advertorial, dan kampanye kreatif bersama Nawaknow Media (PT. Danawa Dalu Kreasi).",
};

const adFormats = [
  {
    channel: "Editorial",
    title: "Sponsored Editorial & Advertorial",
    description:
      "Artikel khusus mengenai rilisan produk, kampanye musik, atau program brand dengan gaya penulisan khas Nawaknow.",
  },
  {
    channel: "Short-Form Video",
    title: "IG Reels & TikTok Production",
    description:
      "Produksi dan distribusi konten vertikal di akun @nawaknow untuk menjangkau audiens musik muda secara organik.",
  },
  {
    channel: "Live Coverage",
    title: "Event & Festival Amplification",
    description:
      "Paket publikasi pra-acara, sorotan lineup di Pendar Panggung Lokal, hingga rekap liputan langsung.",
  },
];

export default function AdvertisePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:py-16">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <header className="space-y-6 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
                Commercial &amp; Brand Partnership
              </p>
              <h1 className="font-heading text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
                Advertise With Nawaknow.
              </h1>
              <p className="max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
                Jangkau komunitas pendengar musik, penikmat konser, dan kreator
                muda Indonesia melalui ekosistem media{" "}
                <strong className="font-semibold text-foreground">
                  PT. Danawa Dalu Kreasi
                </strong>
                .
              </p>

              <div className="pt-2">
                <a
                  href="mailto:nawaknow.id@gmail.com?subject=Advertising%20Inquiry%20-%20Nawaknow%20Media"
                  className="inline-flex items-center gap-2 bg-primary px-5 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Mail className="size-4" aria-hidden />
                  Minta Rate Card
                </a>
              </div>
            </header>

            <div className="lg:col-span-7">
              <div className="border-b border-border pb-3">
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Penempatan &amp; Format
                </h2>
              </div>

              <div className="divide-y divide-border">
                {adFormats.map((item) => (
                  <article key={item.title} className="py-8 first:pt-6">
                    <div className="grid gap-4 sm:grid-cols-12 sm:gap-6">
                      <div className="sm:col-span-4">
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                          {item.channel}
                        </span>
                      </div>
                      <div className="space-y-2.5 sm:col-span-8">
                        <h3 className="font-heading text-2xl font-bold leading-snug tracking-tight">
                          {item.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8 text-sm text-muted-foreground">
                <span>
                  Butuh kolaborasi editorial atau media partner acara?
                </span>
                <Link
                  href="/work-with-us"
                  className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-widest text-foreground underline underline-offset-4 hover:text-primary"
                >
                  Work With Us
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
