import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";
import { notFound } from "next/navigation";

import { ArticleCard } from "@/components/home/article-card";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { getAllCategories, getCategoryBySlug, getPostsByCategory } from "@/lib/mock";
import { getLiveMusicNewsByCategory, getSheetPosts } from "@/lib/music-feed";

export const revalidate = 1800;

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

  const mockPosts = getPostsByCategory(slug);
  const sheetPosts = (await getSheetPosts()).filter(
    (p) => p.category.trim().toLowerCase() === category.name.trim().toLowerCase()
  );
  const posts = [...sheetPosts, ...mockPosts].sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
  const liveItems = await getLiveMusicNewsByCategory(category.name, 12);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <nav className="mb-6 text-sm text-muted-foreground">
            <Link href="/categories" className="hover:text-foreground">
              Categories
            </Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">{category.name}</span>
          </nav>

          <header className="mb-10 max-w-2xl space-y-3">
            <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              {category.name}
            </h1>
            <p className="text-lg text-muted-foreground">{category.description}</p>
            <p className="text-sm text-muted-foreground">
              {posts.length + liveItems.length}{" "}
              {posts.length + liveItems.length === 1 ? "item" : "items"}
            </p>
          </header>

          {posts.length > 0 ? (
            <section className="mb-12 space-y-4">
              <div className="flex flex-col gap-4">
                {posts.map((post) => (
                  <ArticleCard key={post.id} post={post} />
                ))}
              </div>
            </section>
          ) : null}

          {liveItems.length > 0 ? (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Radio className="size-4 text-primary" aria-hidden />
                <h2 className="font-heading text-xl font-semibold tracking-tight">
                  External Music Wire (RSS)
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {liveItems.map((item) => (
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
            </section>
          ) : null}

          {posts.length === 0 && liveItems.length === 0 ? (
            <p className="text-muted-foreground">No stories in this category yet.</p>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
