import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HybridAdBanner } from "@/components/ads/hybrid-ad-banner";
import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ArticleBody } from "@/components/post/article-body";
import { ArticleHeader } from "@/components/post/article-header";
import { MediaEmbedPlayer } from "@/components/post/media-embed-player";
import { PostBackLink } from "@/components/post/post-back-link";
import { ReadingProgress } from "@/components/post/reading-progress";
import { RelatedPosts } from "@/components/post/related-posts";
import { ShareButtons } from "@/components/post/share-buttons";
import { getSheetPostBySlug, getSheetPosts } from "@/lib/music-feed";

export const revalidate = 60;

type PostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getSheetPostBySlug(slug);

  if (!post) {
    return { title: "Post not found" };
  }

  const images = post.imageUrl
    ? [{ url: post.imageUrl, width: 1200, height: 630, alt: post.title }]
    : undefined;

  return {
    title: `${post.title} | Nawaknow Media`,
    description: post.excerpt,
    alternates: {
      canonical: `/posts/${post.slug}`,
    },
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

function getSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = await getSheetPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const allSheetPosts = await getSheetPosts();
  const others = allSheetPosts.filter((item) => item.slug !== slug);
  const related = [
    ...others.filter((item) => item.category === post.category),
    ...others.filter((item) => item.category !== post.category),
  ].slice(0, 4);
  const siteUrl = getSiteUrl();
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    articleSection: post.category,
    author: {
      "@type": "Person",
      name: post.author,
    },
    publisher: {
      "@type": "Organization",
      name: "Nawaknow Media",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/nawaknow-logo-white.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteUrl}/posts/${post.slug}`,
    },
    ...(post.imageUrl ? { image: [post.imageUrl] } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <SiteHeader />
      <ReadingProgress />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 pt-4 pb-3 sm:py-6">
          <PostBackLink />
        </div>

        <article className="border-b">
          <div className="mx-auto max-w-7xl px-4 pb-8 sm:pb-10">
            <div className="mx-auto max-w-3xl space-y-5 sm:space-y-8">
              <ArticleHeader post={post} />
              <figure className="space-y-2">
                <ImagePlaceholder
                  aspectRatio="wide"
                  src={post.imageUrl}
                  alt={post.title}
                  priority
                />
                {post.imageUrl && post.imageCredit ? (
                  <figcaption className="text-xs text-muted-foreground">
                    {post.imageCredit}
                  </figcaption>
                ) : null}
              </figure>
              <MediaEmbedPlayer url={post.mediaUrl} title={post.title} />
              <ArticleBody post={post} />
              <ShareButtons title={post.title} slug={post.slug} />
              <HybridAdBanner
                placement="article"
                adsenseSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE}
                adsenseFormat="auto"
              />
            </div>
          </div>
        </article>

        <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
          <RelatedPosts posts={related} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
