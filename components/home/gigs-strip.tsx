import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";

type GigsStripProps = {
  posts: Post[];
};

export function GigsStrip({ posts }: GigsStripProps) {
  if (posts.length === 0) return null;

  return (
    <section className="border-b border-border bg-card/30">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-border pb-3">
          <div className="flex items-baseline gap-3">
            <h2 className="font-heading text-xl font-bold uppercase tracking-tight sm:text-2xl">
              Gigs &amp; Stage
            </h2>
            <span className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:inline">
              Konser · Tur · Festival
            </span>
          </div>
          <Link
            href="/categories/gigs"
            className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#FF8E72] transition-opacity hover:opacity-80"
          >
            Semua Gigs
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {posts.slice(0, 3).map((post) => (
            <Link
              key={post.id}
              href={postHref(post.slug)}
              className="group flex flex-col border-b border-border/70 pb-4 sm:border-b-0 sm:pb-0"
            >
              <div className="mb-3 overflow-hidden bg-neutral-900">
                <ImagePlaceholder
                  aspectRatio="video"
                  src={post.imageUrl}
                  alt={post.title}
                  category={post.category}
                  className="rounded-none border-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#FF8E72]">
                Gigs · {formatDate(post.publishedAt)}
              </p>
              <h3 className="line-clamp-2 font-heading text-base font-semibold leading-snug tracking-tight transition-colors group-hover:text-primary sm:text-lg">
                {post.title}
              </h3>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
