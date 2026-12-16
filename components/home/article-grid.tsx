import { PaginatedArticleFeed } from "@/components/home/paginated-article-feed";
import type { Post } from "@/lib/types/post";

type ArticleGridProps = {
  posts: Post[];
  pageSize?: number;
  showCategoryFilter?: boolean;
  className?: string;
};

export function ArticleGrid({
  posts,
  pageSize = 12,
  showCategoryFilter = false,
  className,
}: ArticleGridProps) {
  return (
    <PaginatedArticleFeed
      posts={posts}
      pageSize={pageSize}
      title="Artikel Terbaru"
      showCategoryFilter={showCategoryFilter}
      className={className}
    />
  );
}
