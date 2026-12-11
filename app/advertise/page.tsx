import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Mail, Megaphone, Video } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Advertise | Nawaknow Media",
  description:
    "Penempatan iklan, advertorial, dan kampanye kreatif bersama Nawaknow Media (PT. Danawa Dalu Kreasi).",
};

const adFormats = [
  {
    icon: Megaphone,
    title: "Sponsored Editorial & Advertorial",
    description:
      "Artikel khusus mengenai rilisan produk, kampanye musik, atau program brand dengan gaya penulisan khas Nawaknow.",
  },
  {
    icon: Video,
    title: "Short-Form Video (IG Reels & TikTok)",
    description:
      "Produksi dan distribusi konten vertikal di akun @nawaknow untuk menjangkau audiens musik muda secara organik.",
  },
  {
    icon: BarChart3,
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
        <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
          <header className="mb-12 max-w-2xl space-y-4">
            <Badge variant="secondary">Commercial &amp; Brand Partnership</Badge>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Advertise With Nawaknow
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Jangkau komunitas pendengar musik, penikmat konser, dan kreator
              muda Indonesia melalui ekosistem media Nawaknow di bawah{" "}
              <strong className="text-foreground">
                PT. Danawa Dalu Kreasi
              </strong>
              .
            </p>
          </header>

          <section className="mb-12 grid gap-5 md:grid-cols-3">
            {adFormats.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title}>
                  <CardHeader className="space-y-3">
                    <Icon className="size-5 text-primary" aria-hidden />
                    <CardTitle className="font-heading text-lg">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </section>

          <section className="rounded-2xl border bg-muted/30 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="space-y-2">
                <h2 className="font-heading text-xl font-semibold">
                  Minta Rate Card &amp; Media Kit
                </h2>
                <p className="text-sm text-muted-foreground">
                  Kirimkan brief kampanye Anda atau cek halaman{" "}
                  <Link
                    href="/work-with-us"
                    className="text-foreground underline underline-offset-4"
                  >
                    Work With Us
                  </Link>{" "}
                  untuk detail kolaborasi editorial.
                </p>
              </div>
              <a
                href="mailto:nawaknow.id@gmail.com?subject=Advertising%20Inquiry%20-%20Nawaknow%20Media"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Mail className="size-4" aria-hidden />
                Hubungi Tim Bisnis
              </a>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
