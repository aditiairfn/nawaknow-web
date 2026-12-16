import Link from "next/link";

import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";

type NewsTickerProps = {
  posts: Post[];
};

export function NewsTicker({ posts }: NewsTickerProps) {
  if (posts.length === 0) return null;

  const items = posts.slice(0, 6);
  const doubled = [...items, ...items];

  return (
    <div className="border-b border-border bg-card/70 text-xs">
      <div className="mx-auto flex max-w-7xl items-center">
        <div className="shrink-0 bg-primary px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-primary-foreground">
          Latest
        </div>
        <div className="nawa-marquee min-w-0 flex-1 overflow-hidden py-2">
          <div className="nawa-marquee-track items-center gap-8 px-4">
            {doubled.map((post, idx) => (
              <Link
                key={`${post.id}-${idx}`}
                href={postHref(post.slug)}
                className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-muted-foreground transition-colors hover:text-primary"
              >
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                  {post.category}
                </span>
                <span className="font-medium text-foreground/90 hover:text-primary">
                  {post.title}
                </span>
                <span className="text-border" aria-hidden>
                  /
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
