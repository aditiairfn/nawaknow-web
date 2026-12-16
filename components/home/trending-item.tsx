import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";
import { cn } from "@/lib/utils";

type TrendingItemProps = {
  post: Post;
  rank: number;
};

export function TrendingItem({ post, rank }: TrendingItemProps) {
  return (
    <Link
      href={postHref(post.slug)}
      className="group flex items-start gap-3.5 py-3 transition-colors"
    >
      <span
        className={cn(
          "w-7 shrink-0 pt-0.5 font-heading text-xl font-bold tabular-nums leading-none tracking-tight",
          rank === 1 ? "text-primary" : "text-muted-foreground/60"
        )}
      >
        0{rank}
      </span>
      <div className="w-14 shrink-0 overflow-hidden bg-muted">
        <ImagePlaceholder
          aspectRatio="square"
          src={post.imageUrl}
          alt={post.title}
          className="rounded-none border-0 transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug transition-colors group-hover:text-primary">
          {post.title}
        </h3>
        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {post.category} · {formatDate(post.publishedAt)}
        </p>
      </div>
    </Link>
  );
}
