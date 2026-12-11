import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";

type FeaturedHeroProps = {
  post: Post;
};

export function FeaturedHero({ post }: FeaturedHeroProps) {
  return (
    <section className="border-b bg-muted/20">
      <div className="mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:gap-6 sm:py-10 lg:grid-cols-2 lg:items-center lg:gap-10">
        <Link href={postHref(post.slug)} className="group block lg:order-2">
          <ImagePlaceholder
            aspectRatio="video"
            src={post.imageUrl}
            alt={post.title}
            priority
          />
        </Link>
        <div className="space-y-2.5 sm:space-y-4 lg:order-1">
          <Badge variant="secondary">{post.category}</Badge>
          <h1 className="font-heading text-2xl font-semibold leading-[1.18] tracking-tight sm:text-4xl">
            <Link
              href={postHref(post.slug)}
              className="transition-colors hover:text-primary"
            >
              {post.title}
            </Link>
          </h1>
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:line-clamp-none sm:text-lg">
            {post.excerpt}
          </p>
          <p className="text-xs text-muted-foreground sm:text-sm">
            By {post.author} · {formatDate(post.publishedAt)}
          </p>
        </div>
      </div>
    </section>
  );
}
