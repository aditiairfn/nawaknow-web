import Link from "next/link";

import { HybridAdBanner } from "@/components/ads/hybrid-ad-banner";
import { TopChartWidget } from "@/components/home/top-chart-widget";
import { TrendingItem } from "@/components/home/trending-item";
import { getAllCategories } from "@/lib/categories";
import { categoryHref } from "@/lib/category-url";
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
  const categories = getAllCategories();

  return (
    <aside className={cn("space-y-8 lg:sticky lg:top-24 lg:self-start", className)}>
      <section>
        <div className="border-b border-border pb-3">
          <h2 className="font-heading text-lg font-bold uppercase tracking-tight">
            Trending Now
          </h2>
        </div>
        <div className="divide-y divide-border/70">
          {trending.map((post, index) => (
            <TrendingItem key={post.id} post={post} rank={index + 1} />
          ))}
        </div>
      </section>

      <TopChartWidget entries={chartEntries} sourceLabel={chartSourceLabel} />

      <section id="categories">
        <div className="flex items-baseline justify-between gap-2 border-b border-border pb-3">
          <h2 className="font-heading text-lg font-bold uppercase tracking-tight">
            Categories
          </h2>
          <Link
            href="/categories"
            className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary"
          >
            View all
          </Link>
        </div>
        <div className="flex flex-wrap gap-2 pt-4">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={categoryHref(category.slug)}
              className="border border-border px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>

      <HybridAdBanner
        placement="sidebar"
        adsenseSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR}
        adsenseFormat="rectangle"
      />
    </aside>
  );
}
