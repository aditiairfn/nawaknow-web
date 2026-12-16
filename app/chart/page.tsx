import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { fetchAppleTop5, fetchSpotifyTop5 } from "@/lib/chart";
import type { ChartEntry } from "@/lib/studio/presets";
import { cn } from "@/lib/utils";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Top 5 Chart Indonesia | Nawaknow Media",
  description:
    "Tangga lagu terpopuler di Indonesia minggu ini dari Spotify Top 50 Indonesia dan Apple Music.",
};

function ChartColumn({
  title,
  subtitle,
  entries,
}: {
  title: string;
  subtitle: string;
  entries: ChartEntry[];
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-baseline justify-between gap-2 border-b border-border pb-3">
        <h2 className="font-heading text-xl font-bold uppercase tracking-tight sm:text-2xl">
          {title}
        </h2>
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          {subtitle}
        </span>
      </div>

      {entries.length > 0 ? (
        <div className="divide-y divide-border/70">
          {entries.map((entry) => (
            <Link
              key={`${title}-${entry.rank}-${entry.track}`}
              href={`/search?q=${encodeURIComponent(entry.artist)}`}
              className="group flex items-center gap-4 py-4 transition-colors"
            >
              <span
                className={cn(
                  "w-8 shrink-0 font-heading text-2xl font-bold tabular-nums leading-none",
                  entry.rank === 1 ? "text-primary" : "text-muted-foreground/60"
                )}
              >
                0{entry.rank}
              </span>
              <div className="w-16 shrink-0 overflow-hidden bg-muted sm:w-20">
                <ImagePlaceholder
                  aspectRatio="square"
                  src={entry.imageUrl}
                  alt={`${entry.track} - ${entry.artist}`}
                  className="rounded-none border-0 transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate font-heading text-base font-semibold leading-snug transition-colors group-hover:text-primary sm:text-lg">
                  {entry.track}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {entry.artist}
                </p>
              </div>
              <ArrowUpRight
                className="size-4 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-primary"
                aria-hidden
              />
            </Link>
          ))}
        </div>
      ) : (
        <p className="border border-dashed border-border p-6 text-sm text-muted-foreground">
          Data chart sedang tidak tersedia.
        </p>
      )}
    </section>
  );
}

export default async function ChartPage() {
  const [spotifyRes, appleRes] = await Promise.allSettled([
    fetchSpotifyTop5(),
    fetchAppleTop5(),
  ]);

  const spotifyEntries =
    spotifyRes.status === "fulfilled" ? spotifyRes.value : [];
  const appleEntries = appleRes.status === "fulfilled" ? appleRes.value : [];

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:py-14">
          <header className="mb-10 max-w-2xl space-y-2.5 border-b border-border pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              Weekly Music Radar
            </p>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-5xl">
              Top 5 Chart Indonesia
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Lagu yang paling banyak diputar di Indonesia minggu ini. Klik lagu
              untuk mencari berita atau rilisan terkait artisnya di Nawaknow.
            </p>
          </header>

          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <ChartColumn
              title="Spotify Indonesia"
              subtitle="Top 50 ID"
              entries={spotifyEntries}
            />
            <ChartColumn
              title="Apple Music"
              subtitle="Top Songs ID"
              entries={appleEntries}
            />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
