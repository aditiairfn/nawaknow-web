import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";

type TrendingItemProps = {
  post: Post;
  rank: number;
};

export function TrendingItem({ post, rank }: TrendingItemProps) {
  return (
    <Link
      href={postHref(post.slug)}
      className="group flex gap-3 rounded-lg p-1 -m-1 transition-colors hover:bg-muted/50"
    >
      <span className="mt-1 w-5 shrink-0 text-sm font-semibold text-muted-foreground">
        {rank}
      </span>
      <ImagePlaceholder
        aspectRatio="square"
        src={post.imageUrl}
        alt={post.title}
        className="w-16 shrink-0"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="line-clamp-2 font-heading text-sm font-medium leading-snug transition-colors group-hover:text-primary">
          {post.title}
        </h3>
        <p className="text-xs text-muted-foreground">
          {post.category} · {formatDate(post.publishedAt)}
        </p>
      </div>
    </Link>
  );
}
