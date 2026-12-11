import { Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import type { PostDetail } from "@/lib/types/post";

type ArticleHeaderProps = {
  post: PostDetail;
};

export function ArticleHeader({ post }: ArticleHeaderProps) {
  return (
    <header className="space-y-3 sm:space-y-4">
      <Badge variant="secondary">{post.category}</Badge>
      <h1 className="font-heading text-2xl font-semibold leading-[1.18] tracking-tight sm:text-4xl lg:text-5xl">
        {post.title}
      </h1>
      <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
        {post.excerpt}
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground sm:gap-x-4 sm:text-sm">
        <span className="font-medium text-foreground">By {post.author}</span>
        <span aria-hidden>·</span>
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5 sm:size-4" aria-hidden />
          {post.readMinutes} min read
        </span>
      </div>
    </header>
  );
}
