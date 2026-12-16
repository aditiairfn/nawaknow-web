import type { Post, PostDetail } from "@/lib/types/post";

export interface MusicFeedItem {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  url: string;
  source: string;
  category: string;
  publishedAt: string;
  imageUrl?: string;
  imageCredit?: string;
  isInternal?: boolean;
  body?: string[];
}

interface FeedSource {
  name: string;
  url: string;
  category: string;
}

const DEFAULT_FEEDS: FeedSource[] = [
  {
    name: "Pophariini",
    url: "https://pophariini.com/feed/",
    category: "News",
  },
  {
    name: "Whiteboard Journal",
    url: "https://www.whiteboardjournal.com/feed/",
    category: "News",
  },
  {
    name: "NME Music",
    url: "https://www.nme.com/news/music/feed",
    category: "News",
  },
];

const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "application/rss+xml, application/xml, text/xml, text/csv, */*",
};

function safeIsoDate(raw?: string): string {
  if (!raw) return new Date().toISOString();
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function cleanText(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&#8217;|&#8216;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#8211;|&#8212;/g, "–")
    .replace(/\s+/g, " ")
    .trim();
}

function getTagValue(block: string, tagName: string): string {
  const openTag = `<${tagName}`;
  const closeTag = `</${tagName}>`;
  const startIdx = block.toLowerCase().indexOf(openTag.toLowerCase());
  if (startIdx === -1) return "";
  const contentStart = block.indexOf(">", startIdx);
  if (contentStart === -1) return "";
  const endIdx = block.toLowerCase().indexOf(closeTag.toLowerCase(), contentStart);
  if (endIdx === -1) return "";
  return cleanText(block.slice(contentStart + 1, endIdx));
}

function getRawTagSlice(block: string, tagName: string): string {
  const openTag = `<${tagName}`;
  const closeTag = `</${tagName}>`;
  const startIdx = block.toLowerCase().indexOf(openTag.toLowerCase());
  if (startIdx === -1) return "";
  const contentStart = block.indexOf(">", startIdx);
  if (contentStart === -1) return "";
  const endIdx = block.toLowerCase().indexOf(closeTag.toLowerCase(), contentStart);
  if (endIdx === -1) return "";
  return block.slice(contentStart + 1, endIdx);
}

function getLinkUrl(block: string): string {
  const tagLink = getTagValue(block, "link");
  if (tagLink && tagLink.startsWith("http")) return tagLink;
  const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
  return hrefMatch ? hrefMatch[1] : "";
}

function normalizeImageUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/&amp;/g, "&").trim();
  if (cleaned.startsWith("//")) return `https:${cleaned}`;
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  return undefined;
}

function extractRssImage(block: string): string | undefined {
  const mediaMatch =
    block.match(/<media:content[^>]+url=["']([^"']+)["']/i) ||
    block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i) ||
    block.match(/<enclosure[^>]+type=["']image\/[^"']+["'][^>]+url=["']([^"']+)["']/i) ||
    block.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image\//i);
  const mediaUrl = normalizeImageUrl(mediaMatch?.[1]);
  if (mediaUrl) return mediaUrl;

  const rawContent =
    getRawTagSlice(block, "content:encoded") ||
    getRawTagSlice(block, "description") ||
    getRawTagSlice(block, "content") ||
    getRawTagSlice(block, "summary");
  const imgMatch =
    rawContent.match(/<img[^>]+data-lazy-src=["']([^"']+)["']/i) ||
    rawContent.match(/<img[^>]+data-src=["']([^"']+)["']/i) ||
    rawContent.match(/<img[^>]+src=["']([^"']+)["']/i);
  return normalizeImageUrl(imgMatch?.[1]);
}

async function fetchOgImage(articleUrl: string): Promise<string | undefined> {
  if (!articleUrl.startsWith("http")) return undefined;
  try {
    const res = await fetch(articleUrl, {
      headers: {
        ...FETCH_HEADERS,
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(3000),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return undefined;
    const html = (await res.text()).slice(0, 60000);
    const ogMatch =
      html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
    return normalizeImageUrl(ogMatch?.[1]);
  } catch {
    return undefined;
  }
}

async function parseRssItems(xml: string, source: FeedSource): Promise<MusicFeedItem[]> {
  const items: MusicFeedItem[] = [];
  const isAtom = !/<item\b/i.test(xml) && /<entry\b/i.test(xml);
  const splitRegex = isAtom ? /<entry\b[^>]*>/i : /<item\b[^>]*>/i;
  const closeTag = isAtom ? "</entry>" : "</item>";
  const blocks = xml.split(splitRegex).slice(1, 7);

  blocks.forEach((rawBlock, i) => {
    const endIdx = rawBlock.toLowerCase().indexOf(closeTag);
    const block = endIdx === -1 ? rawBlock : rawBlock.slice(0, endIdx);
    const title = getTagValue(block, "title");
    const url = getLinkUrl(block);
    const rawDesc =
      getTagValue(block, "description") ||
      getTagValue(block, "summary") ||
      getTagValue(block, "content");
    const pubDate =
      getTagValue(block, "pubDate") ||
      getTagValue(block, "published") ||
      getTagValue(block, "updated");

    if (!title || !url) return;

    const excerpt =
      rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;

    let detectedCategory = source.category;
    if (STAGE_TITLE_PATTERN.test(title)) {
      detectedCategory = "Gigs";
    } else if (RELEASE_TITLE_PATTERN.test(title)) {
      detectedCategory = "Releases";
    }

    items.push({
      id: `${source.name.toLowerCase().replace(/\s+/g, "-")}-${i}`,
      title,
      excerpt,
      url,
      source: source.name,
      category: detectedCategory,
      publishedAt: safeIsoDate(pubDate),
      imageUrl: extractRssImage(block),
      isInternal: false,
    });
  });

  await Promise.all(
    items.map(async (item) => {
      const looksTiny =
        item.imageUrl &&
        (/-[1-4]\d{2}x[1-4]\d{2}\.(?:jpe?g|png|webp)/i.test(item.imageUrl) ||
          /[?&](?:w|width)=[1-4]\d{2}\b/i.test(item.imageUrl));
      if (!item.imageUrl || looksTiny) {
        const og = await fetchOgImage(item.url);
        if (og) item.imageUrl = og;
      }
    })
  );

  return items;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      row.push(current.trim());
      current = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(current.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      current = "";
    } else {
      current += char;
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

function buildGvizWebFeedUrl(csvUrl: string, sheetName = "WebFeed"): string | null {
  try {
    const parsed = new URL(csvUrl);
    const match = parsed.pathname.match(/\/spreadsheets\/d\/(?!e\/)([a-zA-Z0-9_-]+)/);
    if (!match) return null;
    return `${parsed.origin}/spreadsheets/d/${match[1]}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
  } catch {
    return null;
  }
}

const PRESERVED_UPPER_WORDS = new Set([
  "EP",
  "LP",
  "DJ",
  "MC",
  "OST",
  "MV",
  "ID",
  "UI",
  "XL",
  "II",
  "III",
  "IV",
  "FT",
  "VIP",
  "TV",
  "FM",
  "AM",
  "UK",
  "US",
  "RI",
  "PR",
  "AI",
  "VR",
  "AR",
  "DIY",
  "HQ",
  "X",
]);

function normalizeAllCapsTitle(title: string): string {
  const letters = title.replace(/[^a-zA-Z]/g, "");
  if (letters.length < 4 || letters !== letters.toUpperCase()) {
    return title;
  }
  return title
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part)) return part;
      const core = part.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
      if (core && PRESERVED_UPPER_WORDS.has(core.toUpperCase())) {
        return part.toUpperCase();
      }
      return part.toLowerCase().replace(/[a-zA-Z]/, (c) => c.toUpperCase());
    })
    .join("");
}

export function cleanNewsTitle(raw: string): string {
  const cleaned = raw
    .replace(/^\s*(\[[^\]]+\]|\([^)]+\))\s*/gi, "")
    .replace(/^\s*(siaran pers|press release|press kit|rilis baru)\s*[-–:]+\s*/gi, "")
    .replace(/\s+,/g, ",")
    .replace(/[.,;:]+\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return normalizeAllCapsTitle(cleaned);
}

function isBoilerplateLine(line: string): boolean {
  const lower = line.toLowerCase();
  if (line.length < 30) return true;
  if (/^(pagi|siang|sore|malam)\s+min\b/i.test(lower)) return true;
  if (/^(selamat\s+(pagi|siang|sore|malam)|dear\s+rekan|halo\s+rekan|salam\s+sejahtera)/i.test(lower)) return true;
  if (/^(hormat\s+kami|salam\s+hangat|terima\s+kasih|atas\s+perhatian|demikian\s+siaran)/i.test(lower)) return true;
  if (/^(untuk\s+informasi\s+lebih|narahubung|contact\s+person|cp\s*:|wa\s*:|telp\s*:)/i.test(lower)) return true;
  if (/^(artis|artist|single|album|judul|title|release\s*date|tanggal\s*rilis|genre|label|producer)\s*:/i.test(lower)) return true;
  if (/^(siaran\s+pers|press\s+release|untuk\s+segera\s+rilis|for\s+immediate\s+release|download\s+materi|press\s+here\s+for\s+the\s+kit)/i.test(lower)) return true;
  if (/^(instagram|tiktok|youtube|spotify|apple\s+music|facebook|twitter)\s*:/i.test(lower)) return true;
  if (/can't display html emails|view the newsletter by clicking/i.test(lower)) return true;
  if (/(\+?62[\s.-]?\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{2,5}|08\d{1,3}[\s.-]?\d{3,4}[\s.-]?\d{2,5})/.test(lower)) return true;
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(lower)) return true;
  if (/\b(apabila\s+membutuhkan\s+informasi|informasi\s+lebih\s+lanjut|kesempatan\s+wawancara|media\s+activity|silah?kan\s+hubungi|hubungi\s+email|whatsapp\s*\(?\s*no\s+call|for\s+more\s+information|media\s+inquiries|media\s+relation|digital\s+marketing|playlist\s+curators?)\b/i.test(lower)) return true;
  if (/\b(unduh|download|press\s*kit|folder\s+google\s+drive|ijin\s+menyampaikan|izin\s+menyampaikan|semoga\s+bisa\s+dimuat)\b/i.test(lower)) return true;
  return false;
}

function stripPrBoilerplate(raw: string): string {
  return raw
    .replace(/\[image:[^\]]*\]/gi, " ")
    .replace(/<https?:\/\/[^>]+>/gi, " ")
    .replace(/<[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}>/gi, " ")
    .replace(/\(\s*dengarkan[^)]*\)\s*/gi, " ")
    .replace(/https?:\/\/[^\s)>\]]+/gi, " ")
    .replace(/\*/g, "")
    .replace(/Hello,\s*You have received a newsletter from[^.]*\.\s*However,\s*your email software can't display HTML emails\.\s*You can view the newsletter by clicking here\.?/gi, "")
    .replace(/[A-Z0-9][A-Za-z0-9\s.&]+(?:Presents?|Present)\s*:?\s*/g, "")
    .replace(/Instagram\s*:\s*@[a-zA-Z0-9_.]+/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function cleanSenderName(source: string): string {
  return source
    .replace(/^Email PR\s*\(/i, "")
    .replace(/\)$/, "")
    .replace(/"/g, "")
    .trim() || "Redaksi Nawaknow";
}

function stitchSentences(rawText: string): string[] {
  const blocks = rawText
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => {
      const cleanLines = block
        .split(/\n+/)
        .map((l) => stripPrBoilerplate(l))
        .filter((l) => l.length > 0 && !isBoilerplateLine(l));
      const joinedBlock = cleanLines.join(" ").replace(/\s+/g, " ").trim();
      if (!joinedBlock) return "";
      return /[.!?\"”]$/.test(joinedBlock) ? joinedBlock : `${joinedBlock}.`;
    })
    .filter(Boolean);

  const joined = blocks.join(" ").replace(/\s+/g, " ").trim();
  if (!joined) return [];

  const sentences = joined
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && !isBoilerplateLine(s));

  return sentences;
}

function trimCleanExcerpt(text: string, maxLen = 220): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const lastPeriod = slice.lastIndexOf(". ");
  if (lastPeriod >= Math.floor(maxLen * 0.55)) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > 40) {
    return `${slice.slice(0, lastSpace).trim()}…`;
  }
  return `${slice.trim()}…`;
}

/**
 * Nawaknow Editorial Summary Template:
 * 1. Lead Berita (1–2 kalimat pembuka yang bersih)
 * 2. Sorotan Karya / Detail Rilisan (paragraf isi lengkap dari materi PR, hingga 14 kalimat)
 * 3. Info Rilisan (Rubrik, Sumber PR, dan tautan resmi YouTube/Spotify)
 */
function buildStructuredReleaseSummary(
  title: string,
  excerpt: string,
  fullBodyRaw: string | undefined,
  publicMediaUrl: string,
  category: string,
  source: string
): { summaryExcerpt: string; body: string[] } {
  const isRawPrEmail = /^Email PR/i.test(source.trim());
  const senderLabel = cleanSenderName(source);

  // Jika artikel ditulis/diedit manual (dari DraftKurasi atau Redaksi), pertahankan seluruh paragrafnya
  if (!isRawPrEmail && fullBodyRaw && fullBodyRaw.trim().length > 40) {
    const normalizedBody = fullBodyRaw
      .replace(/\r\n/g, "\n")
      .replace(/The post .*? appeared first on .*?\./gi, "")
      .trim();
    const paragraphSeparator = /\n{2,}/.test(normalizedBody) ? /\n{2,}/ : /\n+/;
    const editedParagraphs = normalizedBody
      .split(paragraphSeparator)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter((p) => p.length > 0);

    if (editedParagraphs.length > 0) {
      const lead = editedParagraphs[0];
      const body = [...editedParagraphs];
      const infoLines = [`Rubrik: ${category} · Sumber: ${senderLabel}.`];
      if (publicMediaUrl) {
        infoLines.push(`Tautan terkait: ${publicMediaUrl}`);
      }
      body.push(infoLines.join(" "));

      const summaryExcerpt = excerpt.trim() || trimCleanExcerpt(lead, 220);

      return { summaryExcerpt, body };
    }
  }

  const sentences = stitchSentences(fullBodyRaw || excerpt);

  const lead =
    sentences[0] ||
    `${title} resmi diperkenalkan dan masuk dalam kurasi ${category} Nawaknow Media.`;

  const detailSentences = sentences.slice(1, 60);
  const paragraphs: string[] = [lead];

  if (detailSentences.length > 0) {
    const chunkSize = detailSentences.length <= 4 ? 2 : 3;
    for (let i = 0; i < detailSentences.length; i += chunkSize) {
      const block = detailSentences.slice(i, i + chunkSize).join(" ");
      if (block) paragraphs.push(block);
    }
  } else {
    paragraphs.push(
      `Melalui ${category}, Nawaknow Media merangkum kabar rilisan dan pembaruan terbaru ini dari materi resmi yang dikirimkan oleh ${senderLabel}.`
    );
  }

  const infoLines = [`Rubrik: ${category} · Materi Rilis: ${senderLabel}.`];
  if (publicMediaUrl) {
    infoLines.push(`Simak rilis resminya: ${publicMediaUrl}`);
  }
  paragraphs.push(infoLines.join(" "));

  const summaryExcerpt = trimCleanExcerpt(lead, 220);

  return { summaryExcerpt, body: paragraphs };
}

function sanitizePublicMediaUrl(raw?: string): string {
  const url = (raw || "").trim();
  if (!url.startsWith("http")) return "";
  const lower = url.toLowerCase();
  if (lower.includes("drive.google") || lower.includes("clicks.mlsend.com")) {
    return "";
  }
  return url;
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function normalizeDriveThumbnail(url: string): string {
  const idMatch = url.match(/drive\.google\.com\/thumbnail\?(?:.*&)?id=([^&]+)/i);
  if (idMatch) {
    return `https://lh3.googleusercontent.com/d/${idMatch[1]}=w1200-rj`;
  }
  if (url.includes("drive.google.com/thumbnail")) {
    if (/sz=w\d+/i.test(url)) {
      return url.replace(/sz=w\d+/i, "sz=w1200");
    }
    return `${url}${url.includes("?") ? "&" : "?"}sz=w1200`;
  }
  return url;
}

async function resolveMediaThumbnail(
  explicitImageUrl: string | undefined,
  mediaUrl: string
): Promise<string | undefined> {
  if (explicitImageUrl?.startsWith("http")) {
    return normalizeDriveThumbnail(explicitImageUrl);
  }
  if (!mediaUrl) return undefined;

  const ytId = extractYouTubeId(mediaUrl);
  if (ytId) {
    const maxRes = `https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg`;
    try {
      const head = await fetch(maxRes, { method: "HEAD", next: { revalidate: 86400 } });
      if (head.ok) return maxRes;
    } catch {
      // fallback to hqdefault
    }
    return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  }

  if (mediaUrl.includes("open.spotify.com/")) {
    try {
      const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
        mediaUrl
      )}`;
      const res = await fetch(oembedUrl, {
        headers: FETCH_HEADERS,
        next: { revalidate: 86400 },
      });
      if (res.ok) {
        const data = (await res.json()) as { thumbnail_url?: string };
        if (data.thumbnail_url) return data.thumbnail_url;
      }
    } catch {
      return undefined;
    }
  }

  return fetchOgImage(mediaUrl);
}

async function fetchCsvRows(
  url: string
): Promise<{ rows: string[][]; error?: string }> {
  const res = await fetch(url, {
    headers: FETCH_HEADERS,
    next: { revalidate: 60 },
  });
  if (!res.ok) {
    return { rows: [], error: `Sheet HTTP ${res.status}` };
  }
  const text = await res.text();
  if (
    text.trim().startsWith("<!DOCTYPE html") ||
    text.trim().startsWith("<html")
  ) {
    return {
      rows: [],
      error: "Sheet returned HTML instead of CSV (check sharing/publish settings)",
    };
  }
  return { rows: parseCsv(text) };
}

type NormalizedSheetRow = {
  date: string;
  title: string;
  excerpt: string;
  url: string;
  category: string;
  source: string;
  messageId: string;
  fullBody: string;
  imageUrl: string;
  imageCredit: string;
  isCurated: boolean;
};

const PUBLISHED_STATUSES = new Set([
  "PUBLISHED",
  "PUBLISH",
  "APPROVED",
  "LIVE",
  "READY",
]);

function mapSheetRowsByHeader(
  rows: string[][],
  options: { requirePublishedStatus?: boolean; isCurated: boolean }
): NormalizedSheetRow[] {
  if (rows.length < 2) return [];

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const hasStatusCol = header.includes("status");
  const idx = (name: string, fallback: number) => {
    const found = header.indexOf(name);
    if (found !== -1) return found;
    return hasStatusCol ? fallback + 1 : fallback;
  };

  const statusIdx = header.indexOf("status");
  const dateIdx = idx("date", 0);
  const titleIdx = idx("title", 1);
  const excerptIdx = idx("excerpt", 2);
  const urlIdx = idx("url", 3);
  const categoryIdx = idx("category", 4);
  const sourceIdx = idx("source", 5);
  const messageIdIdx = idx("messageid", 6);
  const fullBodyIdx = idx("fullbody", 7);
  const imageUrlIdx = idx("imageurl", 8);
  const imageCreditIdx = header.indexOf("imagecredit");

  const results: NormalizedSheetRow[] = [];

  for (const cols of rows.slice(1)) {
    if (options.requirePublishedStatus && statusIdx !== -1) {
      const status = (cols[statusIdx] || "").trim().toUpperCase();
      if (!PUBLISHED_STATUSES.has(status)) continue;
    }

    const title = (cols[titleIdx] || "").trim();
    const messageId = (cols[messageIdIdx] || "").trim();
    if (!title || messageId.startsWith("seed-")) continue;

    results.push({
      date: (cols[dateIdx] || "").trim(),
      title,
      excerpt: (cols[excerptIdx] || "").trim(),
      url: (cols[urlIdx] || "").trim(),
      category: (cols[categoryIdx] || "").trim(),
      source: (cols[sourceIdx] || "").trim(),
      messageId,
      fullBody: (cols[fullBodyIdx] || "").trim(),
      imageUrl: (cols[imageUrlIdx] || "").trim(),
      imageCredit: imageCreditIdx !== -1 ? (cols[imageCreditIdx] || "").trim() : "",
      isCurated: options.isCurated,
    });
  }

  return results;
}

const RELEASE_TITLE_PATTERN =
  /\b(single|singel|album|ep\b|mini\s+album|lagu\s+baru|rilis|merilis|music\s+video|video\s+musik|video\s+klip|mv\b|debut|track|remix)\b/i;
const STAGE_TITLE_PATTERN =
  /\b(konser|gigs?|festival|fest\b|tur\b|tour\b|showcase|lineup|line-up|tiket|ticket|panggung|jadwal\s+manggung|live\s+in)\b/i;
const NEWS_TITLE_PATTERN =
  /\b(meninggal|wafat|tutup\s+usia|berpulang|duka|belasungkawa|died|dies|death|passed\s+away|obituary|tribute|mengenang|penghargaan|award|awards|grammy|ami\s+awards|nominasi|pemenang|rekor|hall\s+of\s+fame|anniversary|dokumenter|documentary|memoar|memoir|bubar|hiatus|hengkang|keluar\s+dari|dipecat|gugatan|digugat|tuntutan|sengketa|hak\s+cipta|royalti|copyright|lawsuit|sued|ditangkap|arrested|penjara|sidang|skandal|kontroversi|boikot|klarifikasi|buka\s+suara|tanggapi|kritik|wawancara|interview|viral|akuisisi|katalog\s+musik|sakit|dirawat|kecelakaan|menikah|cerai)\b/i;

function normalizeFeedCategory(
  rawCategory: string,
  title: string,
  isCurated: boolean
): string {
  if (NEWS_TITLE_PATTERN.test(title)) {
    return "News";
  }

  const key = rawCategory.trim().toLowerCase();

  let canonical = "News";
  if (
    key.includes("panggung") ||
    key.includes("pendar") ||
    key.includes("festival") ||
    key.includes("live") ||
    key.includes("gig")
  ) {
    canonical = "Gigs";
  } else if (
    key.includes("nawrelease") ||
    key.includes("release") ||
    key.includes("rilis")
  ) {
    canonical = "Releases";
  } else if (
    key.includes("news") ||
    key.includes("berita") ||
    key.includes("nawave") ||
    key.includes("nawloop")
  ) {
    canonical = "News";
  } else if (rawCategory.trim()) {
    canonical = rawCategory.trim();
  }

  // Untuk auto-feed non-kurasi (WebFeed), koreksi jika judul jelas rilisan lagu tapi nyasar ke Gigs
  if (
    !isCurated &&
    canonical === "Gigs" &&
    RELEASE_TITLE_PATTERN.test(title) &&
    !STAGE_TITLE_PATTERN.test(title)
  ) {
    return "Releases";
  }

  return canonical;
}

function inferImageCredit(
  explicitCredit: string,
  imageUrl: string | undefined,
  source: string
): string | undefined {
  if (explicitCredit) {
    return explicitCredit.startsWith("Foto:") ? explicitCredit : `Foto: ${explicitCredit}`;
  }
  if (!imageUrl) return undefined;
  try {
    const host = new URL(imageUrl).hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("drive.google.com")) return "Foto: Dok. Press Kit";
    if (host.includes("ytimg.com") || host.includes("youtube.com")) return "Foto: YouTube";
    if (host.includes("scdn.co") || host.includes("spotify.com")) return "Foto: Spotify";
    if (host.includes("pophariini")) return "Foto: Pophariini";
    if (host.includes("whiteboardjournal")) return "Foto: Whiteboard Journal";
    if (host.includes("parapop")) return "Foto: ParaPOP";
    if (host.includes("cultura")) return "Foto: Cultura";
    if (host.includes("soundcorners")) return "Foto: SoundCorners";
    if (host.includes("nme.com") || host.includes("wp.com")) return "Foto: NME / Dok. Sumber";
    if (host.includes("pitchfork") || host.includes("condenast")) return "Foto: Pitchfork";
    if (host.includes("consequence")) return "Foto: Consequence";
    if (host.includes("stereogum")) return "Foto: Stereogum";
    if (host.includes("brooklynvegan")) return "Foto: BrooklynVegan";
    if (host.includes("rollingstone")) return "Foto: Rolling Stone";
    if (host.includes("billboard")) return "Foto: Billboard";
    if (host.includes("spin.com")) return "Foto: Spin";
    return `Foto: ${host}`;
  } catch {
    return source ? `Foto: ${cleanSenderName(source)}` : undefined;
  }
}

function rowPriorityScore(row: NormalizedSheetRow): number {
  return (row.isCurated ? 10 : 0) + (row.imageUrl ? 1 : 0) + (row.fullBody ? 1 : 0);
}

export async function fetchFromGoogleSheetCsv(): Promise<{
  items: MusicFeedItem[];
  error?: string;
}> {
  const csvUrl = process.env.NAWAKNOW_SHEET_CSV_URL?.trim();
  if (!csvUrl) {
    return { items: [], error: "NAWAKNOW_SHEET_CSV_URL not set" };
  }

  try {
    const gvizEmailUrl = buildGvizWebFeedUrl(csvUrl, "WebFeed");
    const gvizKurasiUrl = buildGvizWebFeedUrl(csvUrl, "KurasiWeb");
    const gvizDraftKurasiUrl = buildGvizWebFeedUrl(csvUrl, "DraftKurasi");

    const [initialEmailResult, kurasiResult, draftKurasiResult] = await Promise.all([
      fetchCsvRows(gvizEmailUrl ?? csvUrl),
      gvizKurasiUrl ? fetchCsvRows(gvizKurasiUrl) : Promise.resolve({ rows: [] as string[][] }),
      gvizDraftKurasiUrl
        ? fetchCsvRows(gvizDraftKurasiUrl)
        : Promise.resolve({ rows: [] as string[][] }),
    ]);
    let emailResult = initialEmailResult;

    if ((emailResult.rows.length < 2 || emailResult.error) && gvizEmailUrl && gvizEmailUrl !== csvUrl) {
      const fallback = await fetchCsvRows(csvUrl);
      if (fallback.rows.length >= 2) {
        emailResult = fallback;
      }
    }

    const kurasiRows = mapSheetRowsByHeader(kurasiResult.rows, {
      isCurated: true,
    });
    const draftPublishedRows = mapSheetRowsByHeader(draftKurasiResult.rows, {
      requirePublishedStatus: true,
      isCurated: true,
    });
    const emailRows = mapSheetRowsByHeader(emailResult.rows, {
      isCurated: false,
    });

    const combinedRows = [...kurasiRows, ...draftPublishedRows, ...emailRows];

    if (emailResult.error && combinedRows.length === 0) {
      console.error("[music-feed]", emailResult.error);
      return { items: [], error: emailResult.error };
    }
    if (combinedRows.length === 0) {
      return { items: [] };
    }

    // Deduplicate by MessageId and normalized slug (prefer curated / newest / most complete row)
    const dedupedBySlug = new Map<string, NormalizedSheetRow>();
    const dedupedByMsgId = new Map<string, NormalizedSheetRow>();

    const sortedRawRows = [...combinedRows].sort((a, b) => {
      const dateDiff =
        new Date(safeIsoDate(b.date)).getTime() -
        new Date(safeIsoDate(a.date)).getTime();
      if (dateDiff !== 0) return dateDiff;
      return rowPriorityScore(b) - rowPriorityScore(a);
    });

    for (const row of sortedRawRows) {
      const cleanedTitle = cleanNewsTitle(row.title) || row.title;
      const slugKey = slugifyTitle(cleanedTitle);
      const existing =
        (row.messageId ? dedupedByMsgId.get(row.messageId) : undefined) ??
        (slugKey ? dedupedBySlug.get(slugKey) : undefined);

      if (existing && rowPriorityScore(row) <= rowPriorityScore(existing)) {
        continue;
      }

      if (row.messageId) dedupedByMsgId.set(row.messageId, row);
      if (slugKey) dedupedBySlug.set(slugKey, row);
    }

    const uniqueRows = Array.from(dedupedBySlug.values()).slice(0, 100);

    const items = await Promise.all(
      uniqueRows.map(async (row, index) => {
        const title = cleanNewsTitle(row.title) || row.title;
        const slug = slugifyTitle(title) || `nawaknow-release-${index}`;
        const category = normalizeFeedCategory(row.category, title, row.isCurated);
        const publicMediaUrl = sanitizePublicMediaUrl(row.url);
        const source = row.source || "Nawaknow Editorial";
        const imageUrl = await resolveMediaThumbnail(row.imageUrl, publicMediaUrl);
        const imageCredit = inferImageCredit(row.imageCredit, imageUrl, source);
        const { summaryExcerpt, body } = buildStructuredReleaseSummary(
          title,
          row.excerpt,
          row.fullBody,
          publicMediaUrl,
          category,
          source
        );

        return {
          id: `sheet-${index}`,
          slug,
          publishedAt: safeIsoDate(row.date),
          title,
          excerpt: summaryExcerpt,
          url: `/posts/${slug}`,
          category,
          source,
          imageUrl,
          imageCredit,
          isInternal: true,
          body,
        };
      })
    );

    return { items };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown Sheet fetch error";
    console.error("[music-feed] Sheet error:", msg);
    return { items: [], error: msg };
  }
}

export async function getSheetPosts(): Promise<Post[]> {
  const { items } = await fetchFromGoogleSheetCsv();
  return items
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )
    .map((item) => ({
      id: item.id,
      slug: item.slug || slugifyTitle(item.title),
      title: item.title,
      excerpt: item.excerpt,
      category: item.category,
      author: item.source.startsWith("Email PR")
        ? "Nawaknow Editorial"
        : item.source,
      publishedAt: item.publishedAt,
      viewCount: 1200,
      commentCount: 0,
      imageUrl: item.imageUrl,
      imageCredit: item.imageCredit,
    }));
}

export async function getSheetPostBySlug(
  slug: string
): Promise<PostDetail | undefined> {
  const { items } = await fetchFromGoogleSheetCsv();
  const match = items.find((item) => item.slug === slug);
  if (!match) return undefined;

  const body = match.body?.length
    ? match.body
    : [match.excerpt || match.title];
  const words = body.join(" ").split(/\s+/).length;

  return {
    id: match.id,
    slug: match.slug || slug,
    title: match.title,
    excerpt: match.excerpt,
    category: match.category,
    author: match.source.startsWith("Email PR")
      ? "Nawaknow Editorial"
      : match.source,
    publishedAt: match.publishedAt,
    viewCount: 1200,
    commentCount: 0,
    imageUrl: match.imageUrl,
    imageCredit: match.imageCredit,
    mediaUrl: match.url,
    body,
    readMinutes: Math.max(2, Math.round(words / 200)),
  };
}

async function fetchAllRssFeeds(): Promise<MusicFeedItem[]> {
  const feedResults = await Promise.all(
    DEFAULT_FEEDS.map(async (feed) => {
      try {
        const res = await fetch(feed.url, {
          headers: FETCH_HEADERS,
          next: { revalidate: 1800 },
        });
        if (!res.ok) {
          console.error(`[music-feed] ${feed.name} HTTP ${res.status}`);
          return [];
        }
        const xml = await res.text();
        return await parseRssItems(xml, feed);
      } catch (err) {
        console.error(`[music-feed] ${feed.name} error:`, err);
        return [];
      }
    })
  );

  return feedResults.flat().sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

export async function getRssMusicNews(limit = 6): Promise<MusicFeedItem[]> {
  const rssItems = await fetchAllRssFeeds();
  return rssItems.slice(0, limit);
}

function mergeBalanced(
  sheetItems: MusicFeedItem[],
  rssItems: MusicFeedItem[],
  limit: number
): MusicFeedItem[] {
  const byDateDesc = (a: MusicFeedItem, b: MusicFeedItem) =>
    new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();

  const sortedSheet = [...sheetItems].sort(byDateDesc);
  const sortedRss = [...rssItems].sort(byDateDesc);

  const sheetQuota = Math.min(sortedSheet.length, Math.ceil(limit / 2));
  const pickedSheet = sortedSheet.slice(0, sheetQuota);
  const pickedRss = sortedRss.slice(0, limit - pickedSheet.length);
  const extraSheet = sortedSheet.slice(
    pickedSheet.length,
    limit - pickedSheet.length - pickedRss.length + pickedSheet.length
  );

  return [...pickedSheet, ...pickedRss, ...extraSheet].slice(0, limit);
}

export async function getLiveMusicNewsWithMeta(limit = 9): Promise<{
  items: MusicFeedItem[];
  sheetCount: number;
  rssCount: number;
  sheetError?: string;
}> {
  const [sheetResult, rssItems] = await Promise.all([
    fetchFromGoogleSheetCsv(),
    fetchAllRssFeeds(),
  ]);

  return {
    items: mergeBalanced(sheetResult.items, rssItems, limit),
    sheetCount: sheetResult.items.length,
    rssCount: rssItems.length,
    sheetError: sheetResult.error,
  };
}

export async function getLiveMusicNews(limit = 9): Promise<MusicFeedItem[]> {
  const { items } = await getLiveMusicNewsWithMeta(limit);
  return items;
}

export async function getLiveMusicNewsByCategory(
  categoryName: string,
  limit = 12
): Promise<MusicFeedItem[]> {
  const rssItems = await fetchAllRssFeeds();
  const target = categoryName.trim().toLowerCase();
  return rssItems
    .filter((item) => item.category.trim().toLowerCase() === target)
    .slice(0, limit);
}

export async function searchAllContent(query: string): Promise<{
  posts: Post[];
  rssItems: MusicFeedItem[];
}> {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { posts: [], rssItems: [] };
  }

  const [sheetPosts, rssAll] = await Promise.all([
    getSheetPosts(),
    fetchAllRssFeeds(),
  ]);

  const posts = sheetPosts.filter((post) =>
    `${post.title} ${post.excerpt} ${post.category} ${post.author}`
      .toLowerCase()
      .includes(q)
  );

  const rssItems = rssAll.filter((item) =>
    `${item.title} ${item.excerpt} ${item.source} ${item.category}`
      .toLowerCase()
      .includes(q)
  );

  return { posts, rssItems };
}
