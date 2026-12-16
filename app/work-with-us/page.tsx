import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Work With Us | Nawaknow Media",
  description:
    "Media Kit & Partnership Nawaknow Media (PT. Danawa Dalu Kreasi) — rilisan musik, media partner festival, dan kolaborasi brand.",
};

const formats = [
  {
    program: "NawRELEASE!",
    title: "Press Release & Release Spotlight",
    description:
      "Publikasi single, EP, atau album terbaru musisi independen maupun label ke halaman editorial web serta kanal sosial Nawaknow.",
    deliverable: "Artikel Editorial · Feed & Story @nawaknow",
    subject: "Press Release - [Nama Artis/Band]",
  },
  {
    program: "Pendar Panggung Lokal",
    title: "Media Partner Event & Festival",
    description:
      "Dukungan publikasi agenda tur, showcase intim, dan festival musik—dari pengumuman lineup hingga liputan langsung di lokasi.",
    deliverable: "Pre-Event Promo · On-Site Coverage · Recap Reels",
    subject: "Media Partner - [Nama Event]",
  },
  {
    program: "NAWAVE & Reels",
    title: "Brand Campaign & Creative Story",
    description:
      "Konten editorial tematik dan video pendek vertikal di Instagram & TikTok @nawaknow untuk brand yang relevan dengan kultur musik muda.",
    deliverable: "Branded Reels · Custom Editorial · Social Amplification",
    subject: "Brand Collaboration - [Nama Brand]",
  },
];

export default async function WorkWithUsPage() {
  const posts = await getSheetPosts();
  const showcaseImages = posts.filter((p) => p.imageUrl).slice(0, 3);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Top Color-Block + Visual Header */}
        <section className="border-b border-border bg-[#74121D] text-[#F7FFF7]">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:py-16 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="space-y-4 lg:col-span-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FF8E72]">
                Partnership &amp; Media Kit
              </p>
              <h1 className="font-heading text-4xl font-bold leading-[0.98] tracking-tight sm:text-6xl">
                Work With Nawaknow.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#F7FFF7]/85 sm:text-lg">
                Di bawah naungan{" "}
                <strong className="font-semibold text-[#F7FFF7]">
                  PT. Danawa Dalu Kreasi
                </strong>
                , kami membuka ruang kolaborasi untuk musisi, label, promotor,
                dan brand yang tumbuh bersama skena musik Indonesia.
              </p>
            </div>

            {showcaseImages.length > 0 ? (
              <div className="grid grid-cols-3 gap-2.5 lg:col-span-5">
                {showcaseImages.map((item) => (
                  <div key={item.id} className="overflow-hidden bg-[#0C0F0A]">
                    <ImagePlaceholder
                      aspectRatio="square"
                      src={item.imageUrl}
                      alt={item.title}
                      className="rounded-none border-0 opacity-90"
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {/* Format Kolaborasi Rows */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <div className="mb-2 flex items-baseline justify-between border-b border-border pb-3">
            <h2 className="font-heading text-lg font-bold uppercase tracking-tight sm:text-xl">
              Format Kolaborasi
            </h2>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Web · Instagram · TikTok
            </span>
          </div>

          <div className="divide-y divide-border">
            {formats.map((item) => (
              <article key={item.title} className="py-8 sm:py-10">
                <div className="grid gap-4 lg:grid-cols-12 lg:items-baseline lg:gap-8">
                  <div className="lg:col-span-3">
                    <span className="inline-block bg-muted px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                      {item.program}
                    </span>
                  </div>
                  <div className="space-y-2 lg:col-span-6">
                    <h3 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {item.description}
                    </p>
                    <p className="pt-1 text-xs font-medium uppercase tracking-wider text-[#FF8E72]">
                      {item.deliverable}
                    </p>
                  </div>
                  <div className="lg:col-span-3 lg:text-right">
                    <a
                      href={`mailto:nawaknow.id@gmail.com?subject=${encodeURIComponent(
                        item.subject
                      )}`}
                      className="inline-flex items-center gap-1.5 border border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-widest text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      Ajukan
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Clean Editorial Direct Desk (Night surface + subtle border, easy on the eyes) */}
        <section className="border-t border-border bg-card/50">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-12 sm:py-16 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                Direct Desk
              </p>
              <h2 className="font-heading text-3xl font-bold leading-[1.02] tracking-tight sm:text-5xl">
                Siap rilis karya atau bikin panggung bareng?
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Kirim press kit ke email kami, atau lihat panduan di{" "}
                <Link
                  href="/press"
                  className="font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                >
                  Press &amp; Submissions
                </Link>{" "}
                dan{" "}
                <Link
                  href="/advertise"
                  className="font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                >
                  Advertise
                </Link>
                .
              </p>
            </div>
            <a
              href="mailto:nawaknow.id@gmail.com?subject=Media%20Partner%20%2F%20Partnership%20-%20Nawaknow%20Media"
              className="inline-flex shrink-0 items-center justify-center gap-2.5 bg-primary px-6 py-4 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Mail className="size-4" aria-hidden />
              nawaknow.id@gmail.com
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
