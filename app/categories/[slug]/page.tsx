import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { PaginatedArticleFeed } from "@/components/home/paginated-article-feed";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getAllCategories, getCategoryBySlug } from "@/lib/categories";
import { categoryHref } from "@/lib/category-url";
import { formatDate } from "@/lib/format";
import { getSheetPosts } from "@/lib/music-feed";
import { postHref } from "@/lib/post-url";
import { cn } from "@/lib/utils";

export const revalidate = 60;

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getAllCategories().map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    return { title: "Category not found" };
  }

  return {
    title: `${category.name} | Nawaknow Media`,
    description: category.description,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const allCategories = getAllCategories();
  const posts = (await getSheetPosts())
    .filter(
      (p) => p.category.trim().toLowerCase() === category.name.trim().toLowerCase()
    )
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

  const leadPost = posts[0] ?? null;
  const restPosts = posts.slice(1);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <nav className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              <Link href="/" className="hover:text-primary">
                Home
              </Link>
              <span className="mx-2">/</span>
              <Link href="/categories" className="hover:text-primary">
                Categories
              </Link>
              <span className="mx-2">/</span>
              <span className="text-foreground">{category.name}</span>
            </nav>

            <div className="flex flex-wrap items-center gap-4">
              {allCategories.map((cat) => {
                const active = cat.slug === category.slug;
                return (
                  <Link
                    key={cat.slug}
                    href={categoryHref(cat.slug)}
                    className={cn(
                      "border-b-2 pb-1 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
                      active
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {cat.name}
                  </Link>
                );
              })}
            </div>
          </div>

          <header className="mb-8 max-w-2xl space-y-2.5 sm:mb-10">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em]">
              <span className="text-primary">Rubrik Nawaknow</span>
              <span className="text-muted-foreground tabular-nums">
                {posts.length} Artikel
              </span>
            </div>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-5xl">
              {category.name}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {category.description}
            </p>
          </header>

          {leadPost ? (
            <section className="mb-10 grid gap-6 border-y border-border py-8 lg:grid-cols-12 lg:items-center lg:gap-10">
              <Link
                href={postHref(leadPost.slug)}
                className="group block overflow-hidden bg-muted lg:col-span-7"
              >
                <ImagePlaceholder
                  aspectRatio="video"
                  src={leadPost.imageUrl}
                  alt={leadPost.title}
                  priority
                  className="rounded-none border-0 transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </Link>
              <div className="space-y-3 lg:col-span-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Terbaru di {category.name} · {formatDate(leadPost.publishedAt)}
                </p>
                <h2 className="font-heading text-2xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
                  <Link
                    href={postHref(leadPost.slug)}
                    className="transition-colors hover:text-primary"
                  >
                    {leadPost.title}
                  </Link>
                </h2>
                <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {leadPost.excerpt}
                </p>
                <p className="pt-1 text-xs uppercase tracking-widest text-muted-foreground">
                  By {leadPost.author}
                </p>
              </div>
            </section>
          ) : null}

          {restPosts.length > 0 ? (
            <PaginatedArticleFeed
              posts={restPosts}
              pageSize={12}
              title={`Arsip ${category.name}`}
            />
          ) : !leadPost ? (
            <p className="border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Belum ada artikel di kategori ini.
            </p>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
