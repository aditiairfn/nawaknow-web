import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { getCategoryStyle } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";
import { cn } from "@/lib/utils";

type TrendingItemProps = {
  post: Post;
  rank: number;
};

export function TrendingItem({ post, rank }: TrendingItemProps) {
  const catStyle = getCategoryStyle(post.category);

  return (
    <Link
      href={postHref(post.slug)}
      className="group flex items-start gap-3.5 py-3 transition-colors"
    >
      <span
        className={cn(
          "w-7 shrink-0 pt-0.5 font-heading text-xl font-bold tabular-nums leading-none tracking-tight",
          rank === 1 ? "text-primary" : "text-muted-foreground"
        )}
      >
        0{rank}
      </span>
      <div className="w-14 shrink-0 overflow-hidden bg-neutral-900">
        <ImagePlaceholder
          aspectRatio="square"
          src={post.imageUrl}
          alt={post.title}
          category={post.category}
          className="rounded-none border-0 transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug transition-colors group-hover:text-primary">
          {post.title}
        </h3>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          <span className={cn("font-semibold", catStyle.textClass)}>
            {post.category}
          </span>{" "}
          · {formatDate(post.publishedAt)}
        </p>
      </div>
    </Link>
  );
}
