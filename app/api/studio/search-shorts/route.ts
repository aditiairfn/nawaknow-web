import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";

export interface ShortSearchItem {
  id: string;
  url: string;
  title: string;
  duration: number;
  viewCount: number;
  uploader: string;
  thumbnail: string;
}

const YOUTUBE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
};

function parseDurationSeconds(text: string | undefined): number {
  if (!text) return 0;
  const parts = text
    .trim()
    .split(":")
    .map((n) => Number(n));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function parseCompactViewCount(text: string | undefined): number {
  if (!text) return 0;
  const match = text.match(/([\d.,]+)\s*([KMB])?/i);
  if (!match) return 0;
  const num = Number(match[1].replace(/,/g, ""));
  if (Number.isNaN(num)) return 0;
  const suffix = (match[2] || "").toUpperCase();
  if (suffix === "K") return Math.round(num * 1_000);
  if (suffix === "M") return Math.round(num * 1_000_000);
  if (suffix === "B") return Math.round(num * 1_000_000_000);
  return Math.round(num);
}

function isWithinLast30Days(publishedText: string | undefined): boolean {
  if (!publishedText) return true; // Shorts shelves from sp=EgIIBA== are already filtered to This Month
  const lower = publishedText.toLowerCase();
  if (/(second|minute|hour|day|week)s?\s+ago/.test(lower)) return true;
  if (/\b1\s+month\s+ago\b/.test(lower)) return true;
  if (/(month|year)s?\s+ago/.test(lower)) return false;
  return true;
}

function collectNodes(node: unknown, out: Record<string, unknown>[]) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectNodes(item, out);
    return;
  }
  const obj = node as Record<string, unknown>;
  if ("shortsLockupViewModel" in obj || "videoRenderer" in obj) {
    out.push(obj);
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === "object") {
      collectNodes(val, out);
    }
  }
}

async function fetchYoutubeSearchMonth(
  query: string
): Promise<ShortSearchItem[]> {
  // sp=EgIIBA%3D%3D filters YouTube search to "This month" (last 30 days)
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    query
  )}&sp=EgIIBA%3D%3D`;

  const res = await fetch(url, {
    headers: YOUTUBE_HEADERS,
    cache: "no-store",
  });
  if (!res.ok) return [];

  const html = await res.text();
  const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
  if (!match) return [];

  const data = JSON.parse(match[1]) as unknown;
  const nodes: Record<string, unknown>[] = [];
  collectNodes(data, nodes);

  const items: ShortSearchItem[] = [];

  for (const node of nodes) {
    const s = node.shortsLockupViewModel as
      | {
          onTap?: {
            innertubeCommand?: {
              reelWatchEndpoint?: { videoId?: string };
            };
          };
          overlayMetadata?: {
            primaryText?: { content?: string };
            secondaryText?: { content?: string };
          };
          accessibilityText?: string;
        }
      | undefined;

    if (s) {
      const id = s.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId?.trim();
      if (!id) continue;
      const title =
        s.overlayMetadata?.primaryText?.content?.trim() || "YouTube Shorts";
      const viewsRaw =
        s.overlayMetadata?.secondaryText?.content || s.accessibilityText || "";
      items.push({
        id,
        url: `https://www.youtube.com/shorts/${id}`,
        title,
        duration: 60,
        viewCount: parseCompactViewCount(viewsRaw),
        uploader: "YouTube Shorts",
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      });
      continue;
    }

    const v = node.videoRenderer as
      | {
          videoId?: string;
          title?: { runs?: { text?: string }[] };
          lengthText?: { simpleText?: string };
          publishedTimeText?: { simpleText?: string };
          viewCountText?: { simpleText?: string };
          ownerText?: { runs?: { text?: string }[] };
          navigationEndpoint?: {
            commandMetadata?: {
              webCommandMetadata?: { url?: string };
            };
          };
        }
      | undefined;

    if (v?.videoId) {
      const duration = parseDurationSeconds(v.lengthText?.simpleText);
      const isShortUrl =
        v.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url?.includes(
          "/shorts/"
        ) ?? false;
      const pubText = v.publishedTimeText?.simpleText;

      if (!isWithinLast30Days(pubText)) continue;
      if (!isShortUrl && (duration <= 0 || duration > 180)) continue;

      items.push({
        id: v.videoId.trim(),
        url: `https://www.youtube.com/shorts/${v.videoId.trim()}`,
        title: v.title?.runs?.[0]?.text?.trim() || "YouTube Shorts",
        duration: duration || 60,
        viewCount: parseCompactViewCount(v.viewCountText?.simpleText),
        uploader: v.ownerText?.runs?.[0]?.text?.trim() || "YouTube Creator",
        thumbnail: `https://i.ytimg.com/vi/${v.videoId.trim()}/hqdefault.jpg`,
      });
    }
  }

  return items;
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rawQuery = request.nextUrl.searchParams.get("q")?.trim() || "";
  const baseQuery = rawQuery || "konser musik indonesia viral";

  try {
    const withShortsTag = /\bshorts\b|#shorts/i.test(baseQuery)
      ? baseQuery
      : `${baseQuery} #shorts`;

    const [batchA, batchB] = await Promise.all([
      fetchYoutubeSearchMonth(baseQuery),
      withShortsTag !== baseQuery
        ? fetchYoutubeSearchMonth(withShortsTag)
        : Promise.resolve([]),
    ]);

    const deduped = new Map<string, ShortSearchItem>();
    for (const item of [...batchA, ...batchB]) {
      const existing = deduped.get(item.id);
      if (!existing || item.viewCount > existing.viewCount) {
        deduped.set(item.id, item);
      }
    }

    const sorted = Array.from(deduped.values()).sort(
      (a, b) => b.viewCount - a.viewCount
    );

    return NextResponse.json({
      query: baseQuery,
      items: sorted.slice(0, 12),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mencari YouTube Shorts.";
    console.error("[studio/search-shorts] error:", message);
    return NextResponse.json(
      {
        error:
          "Gagal mencari video Shorts 30 hari terakhir. Pastikan koneksi internet aktif.",
      },
      { status: 500 }
    );
  }
}
