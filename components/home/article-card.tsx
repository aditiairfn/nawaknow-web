import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";
import { cn } from "@/lib/utils";

type ArticleCardProps = {
  post: Post;
  variant?: "grid" | "list";
  className?: string;
};

export function ArticleCard({
  post,
  variant = "grid",
  className,
}: ArticleCardProps) {
  if (variant === "list") {
    return (
      <Link
        href={postHref(post.slug)}
        className={cn(
          "group flex flex-row items-start gap-4 border-b border-border/70 pb-5 transition-colors last:border-b-0 sm:gap-6",
          className
        )}
      >
        <div className="w-24 shrink-0 overflow-hidden bg-muted sm:w-40">
          <ImagePlaceholder
            aspectRatio="square"
            src={post.imageUrl}
            alt={post.title}
            className="rounded-none border-0 transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.14em]">
            <span className="text-primary">{post.category}</span>
            <span className="text-muted-foreground">·</span>
            <span className="font-normal text-muted-foreground">
              {formatDate(post.publishedAt)}
            </span>
          </div>
          <h2 className="line-clamp-2 font-heading text-lg font-semibold leading-snug tracking-tight transition-colors group-hover:text-primary sm:text-xl">
            {post.title}
          </h2>
          <p className="hidden line-clamp-2 text-sm leading-relaxed text-muted-foreground sm:block">
            {post.excerpt}
          </p>
          <p className="pt-1 text-[11px] uppercase tracking-wider text-muted-foreground">
            {post.author}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={postHref(post.slug)}
      className={cn(
        "group flex h-full flex-col border-b border-border/70 pb-5 transition-colors",
        className
      )}
    >
      <div className="mb-3.5 overflow-hidden bg-muted">
        <ImagePlaceholder
          aspectRatio="video"
          src={post.imageUrl}
          alt={post.title}
          className="rounded-none border-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
          <span className="text-primary">{post.category}</span>
          <span className="font-normal text-muted-foreground">
            {formatDate(post.publishedAt)}
          </span>
        </div>
        <h2 className="line-clamp-2 font-heading text-lg font-semibold leading-[1.18] tracking-tight transition-colors group-hover:text-primary sm:text-xl">
          {post.title}
        </h2>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {post.excerpt}
        </p>
        <p className="mt-auto pt-2 text-[11px] uppercase tracking-wider text-muted-foreground">
          {post.author}
        </p>
      </div>
    </Link>
  );
}
