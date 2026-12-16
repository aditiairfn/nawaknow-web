import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";

export interface EventSearchItem {
  id: string;
  title: string;
  snippet: string;
  url: string;
  imageUrl: string;
  source: string;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchViaGoogleCse(
  query: string,
  apiKey: string,
  cx: string
): Promise<EventSearchItem[]> {
  const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(
    apiKey
  )}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(query)}&num=10&gl=id&hl=id`;

  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Google CSE HTTP ${res.status}: ${errText.slice(0, 120)}`);
  }

  const data = (await res.json()) as {
    items?: {
      title?: string;
      snippet?: string;
      link?: string;
      displayLink?: string;
      pagemap?: {
        cse_image?: { src?: string }[];
        cse_thumbnail?: { src?: string }[];
        metatags?: { "og:image"?: string }[];
      };
    }[];
  };

  return (data.items || []).map((item, idx) => {
    const imageUrl =
      item.pagemap?.metatags?.[0]?.["og:image"] ||
      item.pagemap?.cse_image?.[0]?.src ||
      item.pagemap?.cse_thumbnail?.[0]?.src ||
      "";
    return {
      id: `cse-${idx}-${Date.now()}`,
      title: item.title?.trim() || "Event Musik",
      snippet: item.snippet?.replace(/\s+/g, " ").trim() || "",
      url: item.link?.trim() || "",
      imageUrl,
      source: item.displayLink?.trim() || "Google Search",
    };
  });
}

async function searchViaGoogleNewsRss(query: string): Promise<EventSearchItem[]> {
  const fullQuery = `${query} (jadwal OR tiket OR lineup OR konser OR gigs) when:14d`;
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
    fullQuery
  )}&hl=id&gl=ID&ceid=ID:id`;

  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return [];

  const xml = await res.text();
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g);
  const items: EventSearchItem[] = [];

  let idx = 0;
  for (const m of itemMatches) {
    const block = m[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
    const descMatch = block.match(/<description>([\s\S]*?)<\/description>/);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);

    const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : "";
    if (!title) continue;

    items.push({
      id: `rss-${idx++}-${Date.now()}`,
      title,
      snippet: descMatch ? decodeXmlEntities(descMatch[1]).slice(0, 180) : "",
      url: linkMatch ? linkMatch[1].trim() : "",
      imageUrl: "",
      source: sourceMatch ? decodeXmlEntities(sourceMatch[1]) : "Google News",
    });

    if (items.length >= 10) break;
  }

  return items;
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rawQuery = request.nextUrl.searchParams.get("q")?.trim() || "";
  const query = rawQuery || "konser gigs musik jakarta";

  const cseKey = process.env.GOOGLE_CSE_API_KEY?.trim();
  const cseCx = process.env.GOOGLE_CSE_CX?.trim();

  try {
    if (cseKey && cseCx) {
      const items = await searchViaGoogleCse(query, cseKey, cseCx);
      return NextResponse.json({ query, sourceMode: "cse", items });
    }

    const items = await searchViaGoogleNewsRss(query);
    return NextResponse.json({ query, sourceMode: "rss", items });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mencari agenda event.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
