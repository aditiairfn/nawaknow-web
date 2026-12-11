import Image from "next/image";
import { ArrowUpRight, Radio } from "lucide-react";

import { HybridAdBanner } from "@/components/ads/hybrid-ad-banner";
import { ArticleGrid } from "@/components/home/article-grid";
import { FeaturedHero } from "@/components/home/featured-hero";
import { Sidebar } from "@/components/home/sidebar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { getRssMusicNews, getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

export default async function Home() {
  const [sheetPosts, rssWire] = await Promise.all([
    getSheetPosts(),
    getRssMusicNews(6),
  ]);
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

        <section className="border-t bg-muted/20 py-8 sm:py-12">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-6 sm:gap-3">
              <div className="flex items-center gap-2.5">
                <Radio className="size-4 text-primary" aria-hidden />
                <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
                  Music Wire — Auto-Feed
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                Kurasi otomatis dari media musik eksternal (RSS)
              </p>
            </div>
            {rssWire.length > 0 ? (
              <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                {rssWire.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-xl border bg-card p-3.5 transition-colors hover:border-primary/60 sm:p-5"
                  >
                    <div className="space-y-3">
                      {item.imageUrl ? (
                        <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
                          <Image
                            src={item.imageUrl}
                            alt={item.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 400px"
                            quality={70}
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                      ) : null}
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary" className="text-[11px]">
                          {item.source}
                        </Badge>
                        <ArrowUpRight
                          className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                          aria-hidden
                        />
                      </div>
                      <h3 className="font-heading text-lg font-semibold leading-snug group-hover:text-primary">
                        {item.title}
                      </h3>
                      {item.excerpt ? (
                        <p className="line-clamp-3 text-sm text-muted-foreground">
                          {item.excerpt}
                        </p>
                      ) : null}
                    </div>
                    <p className="mt-4 text-xs text-muted-foreground">
                      {new Date(item.publishedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </a>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed bg-card/50 p-6 text-sm text-muted-foreground">
                Belum ada item RSS yang termuat saat ini.
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
