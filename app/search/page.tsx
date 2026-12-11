import type { Metadata } from "next";
import { Search } from "lucide-react";

import { ArticleCard } from "@/components/home/article-card";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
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
    description: "Cari berita rilisan musik, profil artis, dan agenda konser di Nawaknow Media.",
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
                ? `${posts.length} hasil ditemukan`
                : "Ketik nama artis, judul lagu, atau kata kunci di kolom pencarian atas."}
            </p>
          </header>

          {query && posts.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-card/50 p-8 text-center text-sm text-muted-foreground">
              Belum ada artikel atau berita yang cocok dengan kata kunci{" "}
              <span className="font-medium text-foreground">“{query}”</span>.
            </div>
          ) : null}

          {posts.length > 0 ? (
            <section className="space-y-4">
              <div className="flex flex-col gap-4">
                {posts.map((post) => (
                  <ArticleCard key={post.id} post={post} />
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
