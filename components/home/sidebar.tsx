import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { HybridAdBanner } from "@/components/ads/hybrid-ad-banner";
import { TopChartWidget } from "@/components/home/top-chart-widget";
import { TrendingItem } from "@/components/home/trending-item";
import type { ChartEntry } from "@/lib/studio/presets";
import type { Post } from "@/lib/types/post";
import { cn } from "@/lib/utils";

type SidebarProps = {
  trending: Post[];
  chartEntries?: ChartEntry[];
  chartSourceLabel?: string;
  className?: string;
};

export function Sidebar({
  trending,
  chartEntries = [],
  chartSourceLabel,
  className,
}: SidebarProps) {
  return (
    <aside className={cn("space-y-8 lg:sticky lg:top-20 lg:self-start", className)}>
      <section>
        <div className="border-b border-border pb-3">
          <h2 className="font-heading text-lg font-bold uppercase tracking-tight">
            Lainnya di Nawaknow
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            5 rilisan &amp; kabar musik lainnya dari arsip
          </p>
        </div>
        <div className="divide-y divide-border/70">
          {trending.map((post, index) => (
            <TrendingItem key={post.id} post={post} rank={index + 1} />
          ))}
        </div>
      </section>

      <TopChartWidget entries={chartEntries} sourceLabel={chartSourceLabel} />

      <section className="border border-border bg-card/60 p-5">
        <h2 className="font-heading text-base font-bold uppercase tracking-tight text-foreground">
          Kirim Rilisan / Press
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Punya single baru, jadwal tur, atau siaran pers musik? Kirim materi rilis kamu langsung ke meja redaksi Nawaknow.
        </p>
        <Link
          href="/press"
          className="mt-4 inline-flex w-full items-center justify-center gap-2 bg-primary px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90"
        >
          Kirim Materi Press
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </section>

      <HybridAdBanner
        placement="sidebar"
        adsenseSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR}
        adsenseFormat="rectangle"
      />
    </aside>
  );
}
