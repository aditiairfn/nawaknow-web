import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";
import { cn } from "@/lib/utils";

type ArticleCardProps = {
  post: Post;
  className?: string;
};

export function ArticleCard({ post, className }: ArticleCardProps) {
  return (
    <Link
      href={postHref(post.slug)}
      className={cn(
        "group flex flex-row items-start gap-3.5 rounded-xl border bg-card p-3 transition-colors hover:border-primary/50 hover:bg-muted/50 sm:gap-6 sm:p-4",
        className
      )}
    >
      <ImagePlaceholder
        aspectRatio="square"
        src={post.imageUrl}
        alt={post.title}
        className="w-24 shrink-0 sm:w-40 md:w-44"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2">
        <Badge variant="secondary" className="w-fit text-[10px] sm:text-xs">
          {post.category}
        </Badge>
        <h2 className="line-clamp-2 font-heading text-base font-semibold leading-snug transition-colors group-hover:text-primary sm:line-clamp-none sm:text-xl">
          {post.title}
        </h2>
        <p className="hidden line-clamp-2 text-sm leading-relaxed text-muted-foreground sm:block">
          {post.excerpt}
        </p>
        <p className="text-[11px] text-muted-foreground sm:text-xs">
          {post.author} · {formatDate(post.publishedAt)}
        </p>
      </div>
    </Link>
  );
}
