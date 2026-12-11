import {
  getCategoryByName,
  getCategoryBySlug,
  getCategoryNames,
} from "@/lib/mock/categories";
import {
  addToStorageList,
  readStorageList,
} from "@/lib/mock/storage-list";
import type { Post, PostDetail } from "@/lib/types/post";

export const DEMO_DELETED_POSTS_STORAGE_KEY = "northline-demo-deleted-posts";

export const CATEGORIES = getCategoryNames();

function getDeletedPostSlugs(): Set<string> {
  return new Set(readStorageList(DEMO_DELETED_POSTS_STORAGE_KEY));
}

function getActivePosts(): Post[] {
  const deleted = getDeletedPostSlugs();
  if (deleted.size === 0) {
    return MOCK_POSTS;
  }
  return MOCK_POSTS.filter((post) => !deleted.has(post.slug));
}

export function deleteDemoPost(
  slug: string
): { ok: true } | { ok: false; error: string } {
  if (!MOCK_POSTS.some((post) => post.slug === slug)) {
    return { ok: false, error: "Post not found." };
  }
  addToStorageList(DEMO_DELETED_POSTS_STORAGE_KEY, slug);
  return { ok: true };
}

function toPostDetail(post: Post): PostDetail {
  return {
    ...post,
    body: [post.excerpt],
    readMinutes: 2,
  };
}

/** Seed posts cleared — live articles are sourced from Google Sheet PR sync & RSS */
export const MOCK_POSTS: Post[] = [];

export function countPostsByCategory(categoryName: string): number {
  const lower = categoryName.toLowerCase();
  return getActivePosts().filter(
    (post) => post.category.toLowerCase() === lower
  ).length;
}

export function getPostsByCategory(categorySlugOrName: string): Post[] {
  const category =
    getCategoryBySlug(categorySlugOrName) ?? getCategoryByName(categorySlugOrName);

  const categoryName = category?.name ?? categorySlugOrName;

  return [...getActivePosts()]
    .filter((post) => post.category.toLowerCase() === categoryName.toLowerCase())
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
}

export function getFeaturedPost(): Post | null {
  const posts = getActivePosts();
  return posts.find((post) => post.featured) ?? posts[0] ?? null;
}

export function getLatestPosts(limit = 6): Post[] {
  return [...getActivePosts()]
    .filter((post) => !post.featured)
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )
    .slice(0, limit);
}

export function getTrendingPosts(limit = 5): Post[] {
  return [...getActivePosts()]
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, limit);
}

export function getAllPosts(): Post[] {
  return [...getActivePosts()];
}

export function getPostBySlug(slug: string): PostDetail | undefined {
  const post = getActivePosts().find((item) => item.slug === slug);
  if (!post) {
    return undefined;
  }
  return toPostDetail(post);
}

export function getAllPostSlugs(): string[] {
  return getActivePosts().map((post) => post.slug);
}

export function getRelatedPosts(slug: string, limit = 4): Post[] {
  const posts = getActivePosts();
  const current = posts.find((post) => post.slug === slug);
  if (!current) {
    return [];
  }

  const sameCategory = posts.filter(
    (post) => post.slug !== slug && post.category === current.category
  );
  const others = posts.filter(
    (post) => post.slug !== slug && post.category !== current.category
  );

  return [...sameCategory, ...others].slice(0, limit);
}
