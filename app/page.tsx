import { HybridAdBanner } from "@/components/ads/hybrid-ad-banner";
import { ArticleGrid } from "@/components/home/article-grid";
import { FeaturedHero } from "@/components/home/featured-hero";
import { GigsStrip } from "@/components/home/gigs-strip";
import { NewsTicker } from "@/components/home/news-ticker";
import { ReleasesShowcase } from "@/components/home/releases-showcase";
import { Sidebar } from "@/components/home/sidebar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPublicTop5Chart } from "@/lib/chart";
import { getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

export default async function Home() {
  const [sheetPosts, chart] = await Promise.all([
    getSheetPosts(),
    getPublicTop5Chart(),
  ]);
  const tickerPosts = sheetPosts.slice(0, 6);
  const featured = sheetPosts[0] ?? null;
  const subLeads = sheetPosts.slice(1, 4);
  const releasesPosts = sheetPosts
    .filter((p) => p.category.trim().toLowerCase() === "releases")
    .slice(0, 4);
  const gigsPosts = sheetPosts
    .filter((p) => p.category.trim().toLowerCase() === "gigs")
    .slice(0, 3);

  const shownIds = new Set<string>([
    ...(featured ? [featured.id] : []),
    ...subLeads.map((p) => p.id),
    ...releasesPosts.map((p) => p.id),
    ...gigsPosts.map((p) => p.id),
  ]);

  // Sidebar "Pilihan Redaksi": 5 artikel khusus yang tidak pernah muncul di Hero, Sorotan, Rilisan, Gigs, maupun Artikel Terbaru
  const trending = sheetPosts.filter((p) => !shownIds.has(p.id)).slice(0, 5);
  for (const p of trending) shownIds.add(p.id);

  const archivePosts = sheetPosts.filter((p) => !shownIds.has(p.id));

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <NewsTicker posts={tickerPosts} />
        {featured ? <FeaturedHero post={featured} subLeads={subLeads} /> : null}

        <div className="mx-auto max-w-7xl px-4 pt-6">
          <HybridAdBanner
            placement="home"
            adsenseSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME}
            adsenseFormat="horizontal"
          />
        </div>

        <ReleasesShowcase posts={releasesPosts} />
        <GigsStrip posts={gigsPosts} />

        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:py-12 lg:grid-cols-3 lg:gap-10">
          <ArticleGrid
            posts={archivePosts.length > 0 ? archivePosts : sheetPosts.slice(1)}
            pageSize={8}
            showCategoryFilter
            className="lg:col-span-2"
          />
          <Sidebar
            trending={trending}
            chartEntries={chart.entries}
            chartSourceLabel={chart.sourceLabel}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
