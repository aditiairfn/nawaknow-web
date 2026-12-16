import type { Metadata } from "next";
import { Search } from "lucide-react";

import { PaginatedArticleFeed } from "@/components/home/paginated-article-feed";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Input } from "@/components/ui/input";
import { getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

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
    description:
      "Cari berita rilisan musik, profil artis, dan agenda konser di Nawaknow Media.",
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = (q || "").trim();
  const qLower = query.toLowerCase();
  const posts = qLower
    ? (await getSheetPosts()).filter((post) =>
        `${post.title} ${post.excerpt} ${post.category} ${post.author}`
          .toLowerCase()
          .includes(qLower)
      )
    : [];

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:py-14">
          <header className="mb-10 max-w-2xl space-y-4 border-b border-border pb-8">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              <Search className="size-3.5" aria-hidden />
              <span>Pencarian Nawaknow</span>
            </div>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-5xl">
              {query ? `Hasil untuk “${query}”` : "Cari Rilisan & Berita Musik"}
            </h1>
            <form action="/search" method="GET" className="flex gap-2 pt-1">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  name="q"
                  autoComplete="off"
                  spellCheck={false}
                  defaultValue={query}
                  placeholder="Ketik nama artis, judul lagu, atau topik..."
                  className="h-11 rounded-none border-border bg-background pl-9 text-sm focus-visible:border-primary"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 bg-primary px-5 text-xs font-bold uppercase tracking-widest text-primary-foreground transition-opacity hover:opacity-90"
              >
                Cari
              </button>
            </form>
            <p className="text-xs uppercase tracking-widest text-muted-foreground tabular-nums">
              {query
                ? `${posts.length} hasil ditemukan`
                : "Ketik nama artis, judul lagu, atau kata kunci."}
            </p>
          </header>

          {query && posts.length === 0 ? (
            <div className="border border-dashed border-border bg-card/30 p-8 text-center text-sm text-muted-foreground">
              Belum ada artikel atau berita yang cocok dengan kata kunci{" "}
              <span className="font-medium text-foreground">“{query}”</span>.
            </div>
          ) : null}

          {posts.length > 0 ? (
            <PaginatedArticleFeed posts={posts} pageSize={12} showCategoryFilter />
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
