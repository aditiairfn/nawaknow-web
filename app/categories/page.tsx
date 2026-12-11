import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAllCategories } from "@/lib/mock";
import { getRssMusicNews, getSheetPosts } from "@/lib/music-feed";
import { categoryHref } from "@/lib/category-url";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Categories | Nawaknow Media",
  description:
    "Jelajahi rubrik Nawaknow Media—mulai dari rilisan musik, panggung lokal, sampai isu industri.",
};

export default async function CategoriesPage() {
  const categories = getAllCategories();
  const [sheetPosts, rssItems] = await Promise.all([
    getSheetPosts(),
    getRssMusicNews(30),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <header className="mb-10 max-w-2xl space-y-3">
            <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Categories
            </h1>
            <p className="text-lg text-muted-foreground">
              Rubrik dan program editorial Nawaknow Media—rilisan terbaru,
              sorotan skena lokal, dan dinamika industri musik Indonesia.
            </p>
          </header>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const sheetCount = sheetPosts.filter(
                (post) =>
                  post.category.trim().toLowerCase() ===
                  category.name.trim().toLowerCase()
              ).length;
              const rssCount = rssItems.filter(
                (item) =>
                  item.category.trim().toLowerCase() ===
                  category.name.trim().toLowerCase()
              ).length;
              const count = sheetCount + rssCount;

              return (
                <Link key={category.slug} href={categoryHref(category.slug)}>
                  <Card className="h-full transition-colors hover:bg-muted/50">
                    <CardHeader>
                      <CardTitle className="font-heading text-lg">
                        {category.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {category.description}
                      </p>
                      <p className="text-xs font-medium text-muted-foreground">
                        {count} {count === 1 ? "item" : "items"}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
