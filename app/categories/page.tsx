import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getAllCategories } from "@/lib/categories";
import { categoryHref } from "@/lib/category-url";
import { getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Categories | Nawaknow Media",
  description:
    "Jelajahi rubrik Nawaknow Media—mulai dari rilisan musik, panggung lokal, sampai isu industri.",
};

export default async function CategoriesPage() {
  const categories = getAllCategories();
  const posts = await getSheetPosts();

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:py-14">
          <header className="mb-10 max-w-2xl space-y-3 border-b border-border pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              Index Rubrik
            </p>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-5xl">
              Categories
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Rubrik dan program editorial Nawaknow Media—rilisan terbaru,
              sorotan skena lokal, dan dinamika industri musik Indonesia.
            </p>
          </header>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category, idx) => {
              const count = posts.filter(
                (p) =>
                  p.category.trim().toLowerCase() ===
                  category.name.trim().toLowerCase()
              ).length;

              return (
                <Link
                  key={category.slug}
                  href={categoryHref(category.slug)}
                  className="group flex h-full flex-col justify-between border border-border bg-card/40 p-6 transition-colors hover:border-primary"
                >
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-heading text-2xl font-bold tabular-nums text-primary">
                        0{idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
                        {count} Artikel
                      </span>
                    </div>
                    <h2 className="font-heading text-2xl font-bold tracking-tight transition-colors group-hover:text-primary">
                      {category.name}
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {category.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-1.5 border-t border-border/70 pt-4 text-xs font-semibold uppercase tracking-widest text-foreground transition-colors group-hover:text-primary">
                    Jelajahi {category.name}
                    <ArrowRight className="size-3.5" aria-hidden />
                  </div>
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
