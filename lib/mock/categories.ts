import {
  addToStorageList,
  readStorageList,
} from "@/lib/mock/storage-list";
import type { Category } from "@/lib/types/category";

export const DEMO_CATEGORIES_STORAGE_KEY = "northline-demo-categories";
export const DEMO_DELETED_CATEGORIES_STORAGE_KEY =
  "northline-demo-deleted-categories";

function getDeletedCategorySlugs(): Set<string> {
  return new Set(readStorageList(DEMO_DELETED_CATEGORIES_STORAGE_KEY));
}

/** Static category seed data — Nawaknow Media Programs */
export const MOCK_CATEGORIES: Category[] = [
  {
    slug: "pendar-panggung-lokal",
    name: "Pendar Panggung Lokal",
    description:
      "Panduan jadwal konser, showcase intim, dan festival musik mingguan di Indonesia.",
  },
  {
    slug: "nawrelease",
    name: "NawRELEASE!",
    description:
      "Rilis mingguan untuk memperkenalkan single, EP, dan album terbaru musisi lokal maupun internasional.",
  },
  {
    slug: "nawave",
    name: "NAWAVE",
    description:
      "Sorotan industri musik, profil musisi pendatang baru, isu hak cipta, dan tren kultur pop.",
  },
  {
    slug: "nawloops",
    name: "NawLOOPS",
    description:
      "Kurasi potongan lirik ikonik dan kutipan lagu pilihan dari skena musik Indonesia.",
  },
  {
    slug: "nawaknow-news",
    name: "NawaKNOW News",
    description:
      "Berita musik terkini, kabar tur musisi, dan dinamika panggung konser tanah air.",
  },
  {
    slug: "festival-live",
    name: "Festival & Live",
    description:
      "Liputan langsung, rekap festival besar, dan momen terbaik dari panggung ke panggung.",
  },
];

export function getStoredCategories(): Category[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = localStorage.getItem(DEMO_CATEGORIES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    return JSON.parse(raw) as Category[];
  } catch {
    return [];
  }
}

export function saveStoredCategories(categories: Category[]) {
  if (typeof window === "undefined") {
    return;
  }
  localStorage.setItem(DEMO_CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
}

export function getBaseCategories(): Category[] {
  return [...MOCK_CATEGORIES];
}

/** Server-safe: seed categories only (SSG, public pages) */
export function getAllCategories(): Category[] {
  return getBaseCategories();
}

/** Client: seed + localStorage extras from CMS */
export function getAllCategoriesMerged(): Category[] {
  const stored = getStoredCategories();
  const slugs = new Set(MOCK_CATEGORIES.map((c) => c.slug));
  const names = new Set(MOCK_CATEGORIES.map((c) => c.name.toLowerCase()));
  const merged = [...MOCK_CATEGORIES];
  for (const category of stored) {
    if (
      slugs.has(category.slug) ||
      names.has(category.name.toLowerCase())
    ) {
      continue;
    }
    merged.push(category);
    slugs.add(category.slug);
    names.add(category.name.toLowerCase());
  }
  const deleted = getDeletedCategorySlugs();
  return merged
    .filter((category) => !deleted.has(category.slug))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return getAllCategories().find((category) => category.slug === slug);
}

export function getCategoryByName(name: string): Category | undefined {
  const lower = name.toLowerCase();
  return getAllCategories().find(
    (category) => category.name.toLowerCase() === lower
  );
}

export function getCategoryNames(): string[] {
  return getAllCategories().map((category) => category.name);
}

export function getCategoryNamesMerged(): string[] {
  return getAllCategoriesMerged().map((category) => category.name);
}

export function addDemoCategory(input: {
  name: string;
  description: string;
}): { ok: true; category: Category } | { ok: false; error: string } {
  const name = input.name.trim();
  const description = input.description.trim();
  if (!name) {
    return { ok: false, error: "Name is required." };
  }
  if (!description) {
    return { ok: false, error: "Description is required." };
  }

  const all = getAllCategoriesMerged();
  if (all.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: "A category with this name already exists." };
  }

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (all.some((c) => c.slug === slug)) {
    return { ok: false, error: "A category with this slug already exists." };
  }

  const category: Category = { slug, name, description };
  const stored = getStoredCategories();
  stored.push(category);
  saveStoredCategories(stored);

  return { ok: true, category };
}

