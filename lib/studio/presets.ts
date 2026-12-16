import type { MusicFeedItem } from "@/lib/music-feed";

export type StudioTemplate = "carousel" | "release" | "event" | "chart" | "quote" | "reels";

export interface ChartEntry {
  rank: number;
  artist: string;
  track: string;
  genre: string;
  imageUrl: string;
}
export type WatermarkCorner =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface BrandColor {
  id: string;
  name: string;
  hex: string;
  contrastText: string;
}

export const NAWA_COLORS: BrandColor[] = [
  { id: "night", name: "Night", hex: "#0C0F0A", contrastText: "#F7FFF7" },
  { id: "day", name: "Day", hex: "#F7FFF7", contrastText: "#0C0F0A" },
  { id: "burgundy", name: "Burgundy", hex: "#74121D", contrastText: "#F7FFF7" },
  { id: "bistre", name: "Bistre", hex: "#29180F", contrastText: "#F7FFF7" },
  { id: "lime", name: "Lime", hex: "#B9F005", contrastText: "#0C0F0A" },
  { id: "salmon", name: "Salmon", hex: "#FF8E72", contrastText: "#0C0F0A" },
  { id: "strike", name: "Strike Red", hex: "#FF1717", contrastText: "#F7FFF7" },
];

export interface PalettePreset {
  id: string;
  name: string;
  primaryBg: string;
  primaryText: string;
  slide2HeaderBg: string;
  slide2HeaderText: string;
  slide2BodyBg: string;
  slide2BodyText: string;
  reelsBoxBg: string;
  reelsBoxText: string;
  reelsTagBg: string;
  reelsTagText: string;
}

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: "night-day",
    name: "Night + Day",
    primaryBg: "#0C0F0A",
    primaryText: "#F7FFF7",
    slide2HeaderBg: "#0C0F0A",
    slide2HeaderText: "#F7FFF7",
    slide2BodyBg: "#F7FFF7",
    slide2BodyText: "#0C0F0A",
    reelsBoxBg: "#B9F005",
    reelsBoxText: "#0C0F0A",
    reelsTagBg: "#0C0F0A",
    reelsTagText: "#F7FFF7",
  },
  {
    id: "burgundy-day",
    name: "Burgundy + Day",
    primaryBg: "#74121D",
    primaryText: "#F7FFF7",
    slide2HeaderBg: "#74121D",
    slide2HeaderText: "#F7FFF7",
    slide2BodyBg: "#F7FFF7",
    slide2BodyText: "#0C0F0A",
    reelsBoxBg: "#74121D",
    reelsBoxText: "#F7FFF7",
    reelsTagBg: "#0C0F0A",
    reelsTagText: "#F7FFF7",
  },
  {
    id: "acid-lime",
    name: "Night + Lime",
    primaryBg: "#B9F005",
    primaryText: "#0C0F0A",
    slide2HeaderBg: "#0C0F0A",
    slide2HeaderText: "#B9F005",
    slide2BodyBg: "#0C0F0A",
    slide2BodyText: "#F7FFF7",
    reelsBoxBg: "#B9F005",
    reelsBoxText: "#0C0F0A",
    reelsTagBg: "#0C0F0A",
    reelsTagText: "#F7FFF7",
  },
  {
    id: "bistre-salmon",
    name: "Bistre + Salmon",
    primaryBg: "#29180F",
    primaryText: "#FF8E72",
    slide2HeaderBg: "#29180F",
    slide2HeaderText: "#F7FFF7",
    slide2BodyBg: "#F7FFF7",
    slide2BodyText: "#29180F",
    reelsBoxBg: "#FF8E72",
    reelsBoxText: "#0C0F0A",
    reelsTagBg: "#29180F",
    reelsTagText: "#F7FFF7",
  },
  {
    id: "salmon-night",
    name: "Salmon + Night",
    primaryBg: "#FF8E72",
    primaryText: "#0C0F0A",
    slide2HeaderBg: "#FF8E72",
    slide2HeaderText: "#0C0F0A",
    slide2BodyBg: "#0C0F0A",
    slide2BodyText: "#F7FFF7",
    reelsBoxBg: "#FF8E72",
    reelsBoxText: "#0C0F0A",
    reelsTagBg: "#0C0F0A",
    reelsTagText: "#F7FFF7",
  },
  {
    id: "strike-night",
    name: "Strike Red",
    primaryBg: "#FF1717",
    primaryText: "#F7FFF7",
    slide2HeaderBg: "#FF1717",
    slide2HeaderText: "#F7FFF7",
    slide2BodyBg: "#0C0F0A",
    slide2BodyText: "#F7FFF7",
    reelsBoxBg: "#FF1717",
    reelsBoxText: "#F7FFF7",
    reelsTagBg: "#0C0F0A",
    reelsTagText: "#F7FFF7",
  },
];

export interface StudioDraft {
  template: StudioTemplate;
  carouselSlideCount?: 1 | 2 | 3;
  category: string;
  imageUrl: string;
  secondaryImageUrl: string;
  thirdImageUrl?: string;
  photoX: number; // 0..1 (default 0.5)
  photoY: number; // 0..1 (default 0.35)
  photoZoom: number; // 1..2 (default 1)
  textSizeScale: number; // 0.7..1.5 (default 1)
  textOffsetX: number; // -120..120 px (default 0)
  textOffsetY: number; // -240..240 px (default 0)
  coverHeadline: string;
  detailSubheading: string;
  bulletHeading: string;
  bulletsText: string;
  bottomHeading: string;
  bottomText: string;
  releaseLead: string;
  releaseBlurb: string;
  eventTitle?: string;
  eventDateCity?: string;
  eventMeta?: string;
  eventBlurb?: string;
  eventIsCover?: boolean;
  eventCoverHeadline?: string;
  eventCoverSubtitle?: string;
  quoteText?: string;
  quoteAuthor?: string;
  quoteContext?: string;
  quoteAspect?: "story" | "feed";
  chartTitle?: string;
  chartSubtitle?: string;
  chartEntries?: ChartEntry[];
  reelsHook: string;
  videoCredit: string;
  watermarkCorner: WatermarkCorner;
  caption: string;
  sourceLabel: string;
}

export const DEFAULT_RELEASE_BLURB =
  "Rilis mingguan dari nawaknow adalah inisiatif yang bertujuan untuk memperkenalkan dan mempromosikan lagu-lagu baru setiap minggu. Melalui program ini, pendengar akan mendapatkan akses eksklusif ke rilis terbaru dari berbagai artis, baik lokal maupun internasional.";

export const DEFAULT_EVENT_BLURB =
  "Agenda panggung & gigs musik pilihan minggu ini dari nawaknow. Geser untuk cek jadwal, lokasi, dan info tiket.";

export function suggestTemplateForCategory(category: string): StudioTemplate {
  const lower = category.toLowerCase();
  if (lower.includes("release") || lower.includes("rilis")) return "release";
  return "carousel";
}

export function suggestPresetForCategory(category: string): PalettePreset {
  const lower = category.toLowerCase();
  if (lower.includes("release") || lower.includes("rilis")) {
    return PALETTE_PRESETS[1]; // Burgundy + Day
  }
  if (lower.includes("gig") || lower.includes("panggung") || lower.includes("fest")) {
    return PALETTE_PRESETS[2]; // Night + Lime
  }
  return PALETTE_PRESETS[0]; // Night + Day
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 18);
}

export function formatReleaseLead(rawLead: string): string {
  let text = rawLead.replace(/\s+/g, " ").trim();
  if (!text) return "";

  // Convert straight/curly double or single quotes around song/album titles to *“...”*
  text = text.replace(/[“"]([^"”]{2,80})[”"]/g, "*“$1”*");
  text = text.replace(/‘([^’]{2,80})’/g, "*“$1”*");
  text = text.replace(/(^|\s)'([^'\n]{2,60})'(?=[\s.,!?]|$)/g, "$1*“$2”*");

  // Bold leading artist name (1-3 capitalized words, or before common verbs)
  if (!text.startsWith("**")) {
    const withVerb = text.replace(
      /^([A-Z][\w.&'’\-\s]{1,38}?)\s+(rilis|merilis|lepas|melepas|hadirkan|menghadirkan|perkenalkan|memperkenalkan|luncurkan|meluncurkan|kembali|resmi|baru|drops|releases|shares|unveils)\b/i,
      "**$1** $2"
    );
    if (withVerb !== text) {
      text = withVerb;
    } else {
      text = text.replace(
        /^([A-Z][\w.&'’\-]+(?:\s+[A-Z][\w.&'’\-]+){0,2})\s+/,
        "**$1** "
      );
    }
  }

  return text;
}

export function buildDraftFromArticle(item: MusicFeedItem): StudioDraft {
  const template = suggestTemplateForCategory(item.category);
  const rawParagraphs = (item.body && item.body.length > 0 ? item.body : [item.excerpt])
    .filter((p) => !/^Rubrik:/i.test(p.trim()));

  const joinedBody = rawParagraphs.join(" ");
  const sentences = splitSentences(joinedBody);

  const bulletCandidates = sentences
    .slice(0, 4)
    .map((s) => s.trim())
    .filter(Boolean);

  const bulletsText =
    bulletCandidates.length > 0
      ? bulletCandidates.join("\n")
      : item.excerpt || item.title;

  const bottomText =
    sentences.slice(4, 6).join(" ").trim() ||
    rawParagraphs[1] ||
    item.excerpt ||
    `now I know with nawaknow (${item.source}).`;

  const firstPara = rawParagraphs[0] || item.excerpt || `${item.title} resmi meluncur minggu ini.`;
  const rawReleaseLead =
    firstPara.length < 220 && rawParagraphs[1]
      ? `${firstPara} ${rawParagraphs[1]}`
      : firstPara;
  const releaseLead = formatReleaseLead(rawReleaseLead);

  const reelsHook = item.title
    .replace(/[“”"']/g, "")
    .toUpperCase()
    .slice(0, 72);

  const categoryTag =
    item.category.toLowerCase().includes("release")
      ? "#Nawrelease #MusikIndonesia #RilisBaru"
      : item.category.toLowerCase().includes("gig")
        ? "#PendarPanggung #GigsIndonesia #InfoKonser"
        : "#NawaknowNews #MusikIndonesia #BeritaMusik";

  const caption = [
    item.title,
    "",
    item.excerpt || rawReleaseLead,
    "",
    `Baca selengkapnya di nawaknow.id`,
    `Sumber: ${item.source}`,
    "",
    `#Nawaknow #NawaknowMedia ${categoryTag}`,
  ].join("\n");

  return {
    template,
    carouselSlideCount: 2,
    category: item.category,
    imageUrl: item.imageUrl || "",
    secondaryImageUrl: item.imageUrl || "",
    thirdImageUrl: item.imageUrl || "",
    photoX: 0.5,
    photoY: 0.35,
    photoZoom: 1,
    textSizeScale: 1,
    textOffsetX: 0,
    textOffsetY: 0,
    coverHeadline: item.title,
    detailSubheading: `Sorotan ${item.category} — ${item.source}`,
    bulletHeading: "✨ Poin Penting:",
    bulletsText,
    bottomHeading: "🎧 Konteks & Detail:",
    bottomText,
    releaseLead,
    releaseBlurb: DEFAULT_RELEASE_BLURB,
    eventTitle: item.title,
    eventDateCity: "WEEKEND AGENDA • INDONESIA",
    eventMeta:
      bulletsText
        .split("\n")
        .slice(0, 2)
        .join(" • ") || item.excerpt.slice(0, 120),
    eventBlurb: DEFAULT_EVENT_BLURB,
    eventCoverHeadline: "WEEKLY GIGS!",
    eventCoverSubtitle: "AGENDA KONSER & PANGGUNG PILIHAN MINGGU INI",
    quoteText: sentences[0] || item.title,
    quoteAuthor: item.source.replace(/^Email PR\s*\(|\)$/g, "").trim() || "Nawaknow",
    quoteContext: `${item.category.toUpperCase()} • NAWAKNOW`,
    reelsHook,
    videoCredit: "",
    watermarkCorner: "top-left",
    caption,
    sourceLabel: item.source,
  };
}
