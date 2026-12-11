import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HybridAdBanner } from "@/components/ads/hybrid-ad-banner";
import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { Sidebar } from "@/components/home/sidebar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ArticleBody } from "@/components/post/article-body";
import { ArticleHeader } from "@/components/post/article-header";
import { PostBackLink } from "@/components/post/post-back-link";
import { RelatedPosts } from "@/components/post/related-posts";
import { getAllPostSlugs, getPostBySlug } from "@/lib/mock";
import { getSheetPostBySlug, getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

type PostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug) ?? (await getSheetPostBySlug(slug));

  if (!post) {
    return { title: "Post not found" };
  }

  const images = post.imageUrl
    ? [{ url: post.imageUrl, width: 1200, height: 630, alt: post.title }]
    : undefined;

  return {
    title: `${post.title} | Nawaknow Media`,
    description: post.excerpt,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      siteName: "Nawaknow Media",
      locale: "id_ID",
      publishedTime: post.publishedAt,
      authors: [post.author],
      section: post.category,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      ...(post.imageUrl ? { images: [post.imageUrl] } : {}),
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug) ?? (await getSheetPostBySlug(slug));

  if (!post) {
    notFound();
  }

  const allSheetPosts = await getSheetPosts();
  const others = allSheetPosts.filter((item) => item.slug !== slug);
  const related = [
    ...others.filter((item) => item.category === post.category),
    ...others.filter((item) => item.category !== post.category),
  ].slice(0, 4);
  const trending = others.slice(0, 4);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <PostBackLink />
        </div>

        <article className="border-b">
          <div className="mx-auto max-w-7xl px-4 pb-10">
            <div className="mx-auto max-w-3xl space-y-8">
              <ArticleHeader post={post} />
              <ImagePlaceholder
                aspectRatio="wide"
                src={post.imageUrl}
                alt={post.title}
              />
              <ArticleBody post={post} />
              <HybridAdBanner
                placement="article"
                adsenseSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE}
                adsenseFormat="auto"
              />
            </div>
          </div>
        </article>

        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RelatedPosts posts={related} />
          </div>
          <aside className="space-y-6">
            <Sidebar trending={trending} />
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
