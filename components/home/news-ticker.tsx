import Link from "next/link";

import { getCategoryStyle } from "@/lib/categories";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";
import { cn } from "@/lib/utils";

type NewsTickerProps = {
  posts: Post[];
};

export function NewsTicker({ posts }: NewsTickerProps) {
  if (posts.length === 0) return null;

  const items = posts.slice(0, 6);
  const doubled = [...items, ...items];

  return (
    <div className="w-full border-b border-border bg-background text-xs">
      <div className="mx-auto flex w-full max-w-7xl items-center px-4">
        <div className="relative z-10 shrink-0 bg-primary px-3 py-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground">
          Terbaru
        </div>
        <div className="nawa-marquee relative ml-3 min-w-0 flex-1 overflow-hidden py-2">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-14 bg-gradient-to-r from-background via-background/85 to-transparent"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-background via-background/85 to-transparent"
          />
          <div className="nawa-marquee-track items-center gap-8 pl-4 pr-6">
            {doubled.map((post, idx) => {
              const catStyle = getCategoryStyle(post.category);
              return (
                <Link
                  key={`${post.id}-${idx}`}
                  href={postHref(post.slug)}
                  className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-muted-foreground transition-colors hover:text-primary"
                >
                  <span
                    className={cn(
                      "text-xs font-bold uppercase tracking-widest",
                      catStyle.textClass
                    )}
                  >
                    {post.category}
                  </span>
                  <span className="font-medium text-foreground/95 hover:text-primary">
                    {post.title}
                  </span>
                  <span className="text-muted-foreground/70" aria-hidden>
                    /
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
