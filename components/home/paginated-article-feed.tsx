"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { ArticleCard } from "@/components/home/article-card";
import { getCategoryStyle } from "@/lib/categories";
import type { Post } from "@/lib/types/post";
import { cn } from "@/lib/utils";

type PaginatedArticleFeedProps = {
  posts: Post[];
  pageSize?: number;
  title?: string;
  showCategoryFilter?: boolean;
  emptyMessage?: string;
  className?: string;
};

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function PaginatedArticleFeed({
  posts,
  pageSize = 12,
  title,
  showCategoryFilter = false,
  emptyMessage = "Belum ada artikel.",
  className,
}: PaginatedArticleFeedProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [page, setPage] = useState<number>(1);

  const categories = useMemo(() => {
    if (!showCategoryFilter) return [];
    const counts = new Map<string, number>();
    for (const post of posts) {
      const cat = post.category?.trim();
      if (!cat) continue;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
  }, [posts, showCategoryFilter]);

  const filteredPosts = useMemo(() => {
    if (!showCategoryFilter || selectedCategory === "ALL") return posts;
    const target = selectedCategory.toLowerCase();
    return posts.filter((p) => p.category?.trim().toLowerCase() === target);
  }, [posts, selectedCategory, showCategoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const visiblePosts = filteredPosts.slice(startIdx, startIdx + pageSize);
  const pageItems = getPageNumbers(safePage, totalPages);

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === safePage) return;
    setPage(clamped);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section ref={sectionRef} className={cn("scroll-mt-20 space-y-6", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
        {title ? (
          <h2 className="font-heading text-2xl font-bold uppercase tracking-tight">
            {title}
          </h2>
        ) : null}
        {filteredPosts.length > 0 ? (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
            {startIdx + 1}–{Math.min(startIdx + pageSize, filteredPosts.length)} /{" "}
            {filteredPosts.length}
          </p>
        ) : null}
      </div>

      {showCategoryFilter && categories.length > 1 ? (
        <div
          className="-mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border/70 pb-3"
          role="tablist"
          aria-label="Filter kategori artikel"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "ALL"}
            onClick={() => handleSelectCategory("ALL")}
            className={cn(
              "border-b-2 pb-1 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
              selectedCategory === "ALL"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            Semua
          </button>
          {categories.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.name.toLowerCase();
            const catStyle = getCategoryStyle(cat.name);
            return (
              <button
                key={cat.name}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectCategory(cat.name)}
                className={cn(
                  "border-b-2 pb-1 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
                  active
                    ? catStyle.tabActiveClass
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      ) : null}

      {visiblePosts.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2">
          {visiblePosts.map((post) => (
            <ArticleCard key={post.id} post={post} variant="grid" />
          ))}
        </div>
      ) : (
        <p className="border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      )}

      {totalPages > 1 ? (
        <nav
          className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-5"
          aria-label="Navigasi halaman artikel"
        >
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
            Halaman {String(safePage).padStart(2, "0")} dari{" "}
            {String(totalPages).padStart(2, "0")}
          </span>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handlePageChange(safePage - 1)}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-primary disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" aria-hidden />
              Sebelumnya
            </button>

            <div className="flex items-center gap-1">
              {pageItems.map((item, idx) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-1.5 text-xs text-muted-foreground"
                    aria-hidden
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handlePageChange(item)}
                    aria-current={item === safePage ? "page" : undefined}
                    className={cn(
                      "inline-flex h-7 min-w-7 items-center justify-center px-1.5 text-xs font-semibold tabular-nums transition-colors",
                      item === safePage
                        ? "border-b-2 border-primary text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => handlePageChange(safePage + 1)}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-primary disabled:pointer-events-none disabled:opacity-40"
            >
              Berikutnya
              <ChevronRight className="size-3.5" aria-hidden />
            </button>
          </div>
        </nav>
      ) : null}
    </section>
  );
}
