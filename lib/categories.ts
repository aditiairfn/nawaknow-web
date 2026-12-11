export type Category = {
  slug: string;
  name: string;
  description: string;
};

export const CATEGORIES: Category[] = [
  {
    slug: "releases",
    name: "Releases",
    description:
      "Rilis mingguan untuk memperkenalkan single, EP, album, dan video musik terbaru musisi lokal maupun internasional.",
  },
  {
    slug: "gigs",
    name: "Gigs",
    description:
      "Panduan jadwal konser, tur, showcase intim, dan liputan festival musik di Indonesia.",
  },
  {
    slug: "news",
    name: "News",
    description:
      "Berita musik terkini, wawancara, sorotan industri, dan dinamika kultur pop tanah air.",
  },
];

export function getAllCategories(): Category[] {
  return CATEGORIES;
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((category) => category.slug === slug);
}
