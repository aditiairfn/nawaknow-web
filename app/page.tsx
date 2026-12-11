import { HybridAdBanner } from "@/components/ads/hybrid-ad-banner";
import { ArticleGrid } from "@/components/home/article-grid";
import { FeaturedHero } from "@/components/home/featured-hero";
import { Sidebar } from "@/components/home/sidebar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

export default async function Home() {
  const sheetPosts = await getSheetPosts();
  const featured = sheetPosts[0] ?? null;
  const posts = sheetPosts.slice(1, 13);
  const trending = sheetPosts.slice(0, 5);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {featured ? <FeaturedHero post={featured} /> : null}
        <div className="mx-auto max-w-7xl px-4 pt-6">
          <HybridAdBanner
            placement="home"
            adsenseSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME}
            adsenseFormat="horizontal"
          />
        </div>
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:gap-8 sm:py-10 lg:grid-cols-3">
          <ArticleGrid posts={posts} className="lg:col-span-2" />
          <Sidebar trending={trending} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
