import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About | Nawaknow Media",
  description:
    "Nawaknow, under PT. Danawa Dalu Kreasi, is an Indonesian online music media platform dedicated to promoting local musicians and live music culture.",
};

export default async function AboutPage() {
  const posts = await getSheetPosts();
  const gallery = posts.filter((p) => p.imageUrl).slice(0, 4);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Editorial Spread Header */}
        <section className="border-b border-border bg-background">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
              About Nawaknow
            </p>
            <h1 className="max-w-5xl font-heading text-4xl font-bold leading-[1.0] tracking-tight sm:text-6xl lg:text-[4.25rem]">
              Independent Indonesian Music &amp; Live Culture Media.
            </h1>

            {gallery.length > 0 ? (
              <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                {gallery.map((item) => (
                  <div key={item.id} className="overflow-hidden bg-muted">
                    <ImagePlaceholder
                      aspectRatio="square"
                      src={item.imageUrl}
                      alt={item.title}
                      className="rounded-none border-0"
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {/* Burgundy Pull-Quote Band (Official Day + Salmon on Burgundy pairing) */}
        <section className="bg-[#74121D] text-[#F7FFF7]">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:py-10">
            <p className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              “Now I know with nawaknow.”
            </p>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FF8E72]">
              PT. Danawa Dalu Kreasi · Indonesia
            </span>
          </div>
        </section>

        {/* Story & Imprint */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <aside className="space-y-6 text-sm lg:col-span-4">
              <div className="divide-y divide-border border-y border-border">
                <div className="py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Publisher
                  </p>
                  <p className="mt-1 font-heading text-base font-semibold text-foreground">
                    PT. Danawa Dalu Kreasi
                  </p>
                </div>
                <div className="py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Rubrik Utama
                  </p>
                  <p className="mt-1 text-foreground">
                    Releases · Gigs · Music News
                  </p>
                </div>
                <div className="py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Kanal Resmi
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                    <a
                      href="https://www.instagram.com/nawaknow/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium underline underline-offset-4 hover:text-primary"
                    >
                      Instagram
                      <ArrowUpRight className="size-3" aria-hidden />
                    </a>
                    <a
                      href="https://www.tiktok.com/@nawaknow"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium underline underline-offset-4 hover:text-primary"
                    >
                      TikTok
                      <ArrowUpRight className="size-3" aria-hidden />
                    </a>
                    <a
                      href="https://www.youtube.com/@nawaknow_id"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium underline underline-offset-4 hover:text-primary"
                    >
                      YouTube
                      <ArrowUpRight className="size-3" aria-hidden />
                    </a>
                  </div>
                </div>
              </div>
            </aside>

            <div className="space-y-6 font-serif text-base leading-[1.85] text-muted-foreground sm:text-[1.125rem] lg:col-span-8">
              <p className="text-lg leading-[1.75] text-foreground sm:text-xl">
                <strong>Nawaknow</strong>, under the umbrella of{" "}
                <strong>PT. Danawa Dalu Kreasi</strong>, is an online music
                media platform dedicated to the promotion and development of
                Indonesian musicians—providing a space to introduce new works
                and document the local music industry.
              </p>
              <p>
                Through editorial storytelling, weekly gig guides (
                <strong className="font-medium text-foreground">
                  Pendar Panggung Lokal
                </strong>
                ), new release spotlights, and festival coverage, we connect
                emerging and established artists with listeners, promoters, and
                creative partners across Indonesia.
              </p>
              <div className="flex flex-wrap gap-3 pt-2 font-sans">
                <Link
                  href="/work-with-us"
                  className="inline-flex items-center gap-1.5 bg-primary px-5 py-3 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Work With Us
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 border border-border px-5 py-3 text-xs font-bold uppercase tracking-widest text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  Contact
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
