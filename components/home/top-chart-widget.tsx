import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import type { ChartEntry } from "@/lib/studio/presets";
import { cn } from "@/lib/utils";

type TopChartWidgetProps = {
  entries: ChartEntry[];
  sourceLabel?: string;
};

export function TopChartWidget({ entries, sourceLabel }: TopChartWidgetProps) {
  if (entries.length === 0) return null;

  return (
    <section>
      <div className="flex items-baseline justify-between gap-2 border-b border-border pb-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="whitespace-nowrap font-heading text-lg font-bold uppercase tracking-tight">
            Top 5 Indonesia
          </h2>
          {sourceLabel ? (
            <span className="hidden whitespace-nowrap text-xs font-semibold uppercase tracking-[0.12em] text-primary sm:inline lg:hidden xl:inline">
              {sourceLabel}
            </span>
          ) : null}
        </div>
        <Link
          href="/chart"
          className="shrink-0 whitespace-nowrap text-xs font-semibold uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary"
        >
          Chart Lengkap
        </Link>
      </div>

      <div className="divide-y divide-border/70">
        {entries.slice(0, 5).map((entry) => (
          <Link
            key={`${entry.rank}-${entry.track}`}
            href={`/search?q=${encodeURIComponent(entry.artist)}`}
            className="group flex items-center gap-3 py-3 transition-colors"
          >
            <span
              className={cn(
                "w-6 shrink-0 font-heading text-lg font-bold tabular-nums leading-none",
                entry.rank === 1 ? "text-primary" : "text-muted-foreground"
              )}
            >
              0{entry.rank}
            </span>
            <div className="w-11 shrink-0 overflow-hidden bg-neutral-900">
              <ImagePlaceholder
                aspectRatio="square"
                src={entry.imageUrl}
                alt={`${entry.track} - ${entry.artist}`}
                className="rounded-none border-0 transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-heading text-sm font-semibold leading-snug transition-colors group-hover:text-primary">
                {entry.track}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {entry.artist}
              </p>
            </div>
            <ArrowUpRight
              className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
              aria-hidden
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
