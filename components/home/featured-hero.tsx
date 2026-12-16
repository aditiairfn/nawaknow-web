import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { formatDate } from "@/lib/format";
import { postHref } from "@/lib/post-url";
import type { Post } from "@/lib/types/post";

type FeaturedHeroProps = {
  post: Post;
  subLeads?: Post[];
};

export function FeaturedHero({ post, subLeads = [] }: FeaturedHeroProps) {
  const hasSubLeads = subLeads.length > 0;

  return (
    <section className="border-b border-border bg-background">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:py-10 lg:grid-cols-12 lg:gap-10">
        {/* Main Lead Story */}
        <div className={hasSubLeads ? "lg:col-span-8" : "lg:col-span-12"}>
          <Link
            href={postHref(post.slug)}
            className="group mb-5 block overflow-hidden bg-muted"
          >
            <ImagePlaceholder
              aspectRatio="video"
              src={post.imageUrl}
              alt={post.title}
              priority
              className="rounded-none border-0 transition-transform duration-500 ease-out group-hover:scale-[1.02]"
            />
          </Link>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em]">
              <span className="bg-primary px-2 py-0.5 text-primary-foreground">
                {post.category}
              </span>
              <span className="text-muted-foreground">
                {formatDate(post.publishedAt)}
              </span>
            </div>

            <h1 className="font-heading text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
              <Link
                href={postHref(post.slug)}
                className="transition-colors hover:text-primary"
              >
                {post.title}
              </Link>
            </h1>

            <p className="max-w-3xl line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {post.excerpt}
            </p>

            <p className="pt-1 text-xs font-medium uppercase tracking-widest text-muted-foreground">
              By {post.author}
            </p>
          </div>
        </div>

        {/* Sub-Leads Column (Pitchfork / Pophariini style) */}
        {hasSubLeads ? (
          <div className="flex flex-col border-t border-border pt-6 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div className="border-b border-border pb-2.5">
              <h2 className="font-heading text-sm font-bold uppercase tracking-[0.16em]">
                Dispatch &amp; Highlights
              </h2>
            </div>

            <div className="flex flex-1 flex-col divide-y divide-border/70">
              {subLeads.slice(0, 3).map((item) => (
                <Link
                  key={item.id}
                  href={postHref(item.slug)}
                  className="group flex items-start gap-3.5 py-4 first:pt-4 last:pb-0"
                >
                  <div className="w-24 shrink-0 overflow-hidden bg-muted sm:w-28">
                    <ImagePlaceholder
                      aspectRatio="square"
                      src={item.imageUrl}
                      alt={item.title}
                      className="rounded-none border-0 transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em]">
                      <span className="text-primary">{item.category}</span>
                      <span className="text-muted-foreground">
                        {formatDate(item.publishedAt)}
                      </span>
                    </div>
                    <h3 className="line-clamp-3 font-heading text-base font-semibold leading-snug tracking-tight transition-colors group-hover:text-primary">
                      {item.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
