import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";

type RelatedPostsProps = {
  posts: Post[];
};

export function RelatedPosts({ posts }: RelatedPostsProps) {
  if (posts.length === 0) {
    return null;
  }

  return (
    <section aria-label="Related Stories" className="space-y-4">
      <h2 className="font-heading text-lg font-bold tracking-tight sm:text-xl">
        Related Stories
      </h2>

      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={postHref(post.slug)}
            className="group flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-colors hover:border-primary/60 sm:w-auto sm:max-w-none"
          >
            <ImagePlaceholder
              aspectRatio="wide"
              src={post.imageUrl}
              alt={post.title}
              className="w-full rounded-none border-0"
            />
            <div className="flex flex-1 flex-col justify-between space-y-1.5 p-3.5">
              <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug transition-colors group-hover:text-primary sm:text-base">
                {post.title}
              </h3>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {post.category} · {formatDate(post.publishedAt)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
