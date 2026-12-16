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

export type CategoryStyle = {
  textClass: string;
  badgeClass: string;
  tabActiveClass: string;
};

export function getCategoryStyle(category?: string): CategoryStyle {
  const normalized = category?.trim().toLowerCase() ?? "";
  if (normalized === "gigs") {
    return {
      textClass: "text-[#FF8E72]",
      badgeClass: "bg-[#FF8E72] text-[#0C0F0A]",
      tabActiveClass: "border-[#FF8E72] text-[#FF8E72]",
    };
  }
  if (normalized === "news") {
    return {
      textClass: "text-[#60A5FA]",
      badgeClass: "bg-[#60A5FA] text-[#0C0F0A]",
      tabActiveClass: "border-[#60A5FA] text-[#60A5FA]",
    };
  }
  // Default / Releases: Lime (#B9F005)
  return {
    textClass: "text-[#B9F005]",
    badgeClass: "bg-[#B9F005] text-[#0C0F0A]",
    tabActiveClass: "border-[#B9F005] text-[#B9F005]",
  };
}
