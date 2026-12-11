import Link from "next/link";

import { ImagePlaceholder } from "@/components/home/image-placeholder";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Related Stories</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {posts.map((post, index) => (
          <div key={post.id}>
            <Link
              href={postHref(post.slug)}
              className="group flex gap-3 rounded-lg p-1 -m-1 transition-colors hover:bg-muted/50"
            >
              <ImagePlaceholder
                aspectRatio="square"
                src={post.imageUrl}
                alt={post.title}
                className="w-20 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="line-clamp-2 font-heading text-sm font-medium leading-snug transition-colors group-hover:text-primary">
                  {post.title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {post.category} · {formatDate(post.publishedAt)}
                </p>
              </div>
            </Link>
            {index < posts.length - 1 ? <Separator className="mt-4" /> : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
