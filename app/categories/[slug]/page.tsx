import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleCard } from "@/components/home/article-card";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getAllCategories, getCategoryBySlug } from "@/lib/categories";
import { getSheetPosts } from "@/lib/music-feed";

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

  const posts = (await getSheetPosts())
    .filter(
      (p) => p.category.trim().toLowerCase() === category.name.trim().toLowerCase()
    )
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:py-14">
          <nav className="mb-4 text-sm text-muted-foreground sm:mb-6">
            <Link href="/categories" className="hover:text-foreground">
              Categories
            </Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">{category.name}</span>
          </nav>

          <header className="mb-8 max-w-2xl space-y-2.5 sm:mb-10 sm:space-y-3">
            <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-4xl">
              {category.name}
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">{category.description}</p>
          </header>

          {posts.length > 0 ? (
            <section className="space-y-4">
              <div className="flex flex-col gap-4">
                {posts.map((post) => (
                  <ArticleCard key={post.id} post={post} />
                ))}
              </div>
            </section>
          ) : (
            <p className="text-muted-foreground">No stories in this category yet.</p>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
