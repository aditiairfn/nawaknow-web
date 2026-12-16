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
    <section aria-label="Related Stories" className="space-y-5">
      <div className="border-b border-border pb-2.5">
        <h2 className="font-heading text-lg font-bold uppercase tracking-tight sm:text-xl">
          Related Stories
        </h2>
      </div>

      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={postHref(post.slug)}
            className="group flex w-[78vw] max-w-[300px] shrink-0 snap-start flex-col border-b border-border/70 pb-4 sm:w-auto sm:max-w-none"
          >
            <div className="mb-3 overflow-hidden bg-muted">
              <ImagePlaceholder
                aspectRatio="wide"
                src={post.imageUrl}
                alt={post.title}
                className="w-full rounded-none border-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between space-y-1.5">
              <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug transition-colors group-hover:text-primary sm:text-base">
                {post.title}
              </h3>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <span className="text-primary">{post.category}</span> ·{" "}
                {formatDate(post.publishedAt)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
