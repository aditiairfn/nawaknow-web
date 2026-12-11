import type { MetadataRoute } from "next";

import { getSheetPosts } from "@/lib/music-feed";

const STATIC_ROUTES = [
  "",
  "/categories",
  "/categories/nawrelease",
  "/categories/pendar-panggung-lokal",
  "/categories/nawave",
  "/categories/nawloops",
  "/categories/nawaknow-news",
  "/categories/festival-live",
  "/work-with-us",
  "/about",
  "/contact",
  "/advertise",
  "/press",
  "/privacy-policy",
  "/cookie-notice",
  "/terms-of-use",
];

function getBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "hourly" : "weekly",
    priority: route === "" ? 1.0 : route.startsWith("/categories") ? 0.8 : 0.6,
  }));

  const posts = await getSheetPosts();
  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/posts/${post.slug}`,
    lastModified: new Date(post.publishedAt),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticEntries, ...postEntries];
}
