import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight, Radio, Search } from "lucide-react";

import { ArticleCard } from "@/components/home/article-card";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { searchAllContent } from "@/lib/music-feed";

export const revalidate = 300;

type SearchPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const { q } = await searchParams;
  const query = (q || "").trim();
  return {
    title: query
      ? `Cari "${query}" | Nawaknow Media`
      : "Search | Nawaknow Media",
    description: "Cari berita rilisan musik, profil artis, dan agenda konser di Nawaknow Media.",
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = (q || "").trim();
  const { posts, rssItems } = await searchAllContent(query);
  const total = posts.length + rssItems.length;

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <header className="mb-10 max-w-2xl space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Search className="size-4" aria-hidden />
              <span>Pencarian Nawaknow</span>
            </div>
            <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              {query ? `Hasil untuk “${query}”` : "Cari Rilisan & Berita Musik"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {query
                ? `${total} hasil ditemukan dari rilis redaksi & Music Wire`
                : "Ketik nama artis, judul lagu, atau kata kunci di kolom pencarian atas."}
            </p>
          </header>

          {query && total === 0 ? (
            <div className="rounded-xl border border-dashed bg-card/50 p-8 text-center text-sm text-muted-foreground">
              Belum ada artikel atau berita yang cocok dengan kata kunci{" "}
              <span className="font-medium text-foreground">“{query}”</span>.
            </div>
          ) : null}

          {posts.length > 0 ? (
            <section className="mb-12 space-y-4">
              <h2 className="font-heading text-xl font-semibold tracking-tight">
                Rilisan &amp; Berita Nawaknow
              </h2>
              <div className="flex flex-col gap-4">
                {posts.map((post) => (
                  <ArticleCard key={post.id} post={post} />
                ))}
              </div>
            </section>
          ) : null}

          {rssItems.length > 0 ? (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Radio className="size-4 text-primary" aria-hidden />
                <h2 className="font-heading text-xl font-semibold tracking-tight">
                  Music Wire (RSS)
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rssItems.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-xl border bg-card p-5 transition-colors hover:border-primary/60"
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
                            className="object-cover object-[center_25%] transition-transform duration-300 group-hover:scale-[1.03]"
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
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
