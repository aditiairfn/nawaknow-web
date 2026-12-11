import type { Metadata } from "next";
import { Mail, Megaphone, Music2, Sparkles } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Work With Us | Nawaknow Media",
  description:
    "Media Kit & Partnership Nawaknow Media (PT. Danawa Dalu Kreasi) — rilisan musik, media partner festival, dan kolaborasi brand.",
};

const partnershipPackages = [
  {
    icon: Music2,
    title: "Press Release & Release Spotlight",
    tag: "NawRELEASE!",
    description:
      "Publikasi single, EP, atau album terbaru musisi independen dan label ke halaman editorial web serta kanal sosial Nawaknow.",
  },
  {
    icon: Megaphone,
    title: "Media Partner Event & Festival",
    tag: "Pendar Panggung Lokal",
    description:
      "Dukungan publikasi agenda tur, showcase intim, dan festival musik—dari pengumuman lineup hingga liputan langsung di lokasi.",
  },
  {
    icon: Sparkles,
    title: "Brand Campaign & Creative Story",
    tag: "NAWAVE & Reels",
    description:
      "Konten editorial tematik dan video pendek vertikal di Instagram & TikTok @nawaknow untuk brand yang relevan dengan kultur musik muda.",
  },
];

const audienceHighlights = [
  { label: "Fokus Utama", value: "Musik & Kultur Independen Indonesia" },
  { label: "Kanal Aktif", value: "Web Hub, Instagram @nawaknow, TikTok @nawaknow" },
  { label: "Payung Usaha", value: "PT. Danawa Dalu Kreasi" },
];

export default function WorkWithUsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
          <header className="mb-12 max-w-2xl space-y-4">
            <Badge variant="secondary">Media Kit &amp; Partnership</Badge>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Work With Nawaknow
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Nawaknow Media (PT. Danawa Dalu Kreasi) membuka ruang kolaborasi
              strategis untuk musisi, label rekaman, promotor konser, dan brand
              yang ingin menjangkau pendengar musik Indonesia.
            </p>
          </header>

          <section className="mb-12 grid gap-4 sm:grid-cols-3">
            {audienceHighlights.map((item) => (
              <Card key={item.label}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {item.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-heading text-base font-semibold">
                    {item.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </section>

          <section className="mb-12 space-y-6">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Format Kolaborasi
            </h2>
            <div className="grid gap-5 md:grid-cols-3">
              {partnershipPackages.map((pkg) => {
                const Icon = pkg.icon;
                return (
                  <Card key={pkg.title} className="flex flex-col justify-between">
                    <CardHeader className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Icon className="size-5 text-primary" aria-hidden />
                        <Badge variant="outline" className="text-[11px]">
                          {pkg.tag}
                        </Badge>
                      </div>
                      <CardTitle className="font-heading text-lg">
                        {pkg.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {pkg.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border bg-muted/30 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl space-y-2">
                <h2 className="font-heading text-xl font-semibold">
                  Kirim Siaran Pers atau Ajukan Media Partner
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Gunakan subjek{" "}
                  <code className="text-foreground">
                    Press Release - [Nama Artis/Band]
                  </code>{" "}
                  untuk rilisan karya, atau{" "}
                  <code className="text-foreground">
                    Media Partner - [Nama Event]
                  </code>{" "}
                  untuk kerja sama acara dan festival.
                </p>
              </div>
              <a
                href="mailto:nawaknow.id@gmail.com?subject=Media%20Partner%20%2F%20Partnership%20-%20Nawaknow%20Media"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Mail className="size-4" aria-hidden />
                nawaknow.id@gmail.com
              </a>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
