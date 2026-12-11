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
        "group flex flex-col gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-muted/50 sm:flex-row sm:items-start sm:gap-6",
        className
      )}
    >
      <ImagePlaceholder
        aspectRatio="square"
        src={post.imageUrl}
        alt={post.title}
        className="aspect-[16/10] w-full sm:aspect-square sm:w-40 md:w-44"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Badge variant="secondary" className="w-fit">
          {post.category}
        </Badge>
        <h2 className="font-heading text-xl font-semibold leading-snug transition-colors group-hover:text-primary">
          {post.title}
        </h2>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {post.excerpt}
        </p>
        <p className="text-xs text-muted-foreground">
          {post.author} · {formatDate(post.publishedAt)}
        </p>
      </div>
    </Link>
  );
}
