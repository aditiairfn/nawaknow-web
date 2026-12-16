import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import { getLiveMusicNews, type MusicFeedItem } from "@/lib/music-feed";

export const dynamic = "force-dynamic";

function decodeEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#8217;|&#8216;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchAppleMusicIdSongs(): Promise<MusicFeedItem[]> {
  const res = await fetch(
    "https://rss.marketingtools.apple.com/api/v2/id/music/most-played/25/songs.json",
    {
      cache: "no-store",
      signal: AbortSignal.timeout(6_000),
    }
  );
  if (!res.ok) return [];
  const json = (await res.json()) as {
    feed?: {
      results?: {
        id?: string;
        artistName?: string;
        name?: string;
        releaseDate?: string;
        artworkUrl100?: string;
        url?: string;
        genres?: { name?: string }[];
      }[];
    };
  };

  return (json.feed?.results || []).slice(0, 15).map((song, idx) => {
    const artist = song.artistName?.trim() || "Artis";
    const track = song.name?.trim() || "Single Terbaru";
    const genre = song.genres?.[0]?.name || "Musik";
    const art = (song.artworkUrl100 || "").replace(/\/\d+x\d+bb\./, "/1080x1080bb.");
    const title = `${artist} — "${track}" (#${idx + 1} Chart ID)`;
    const excerpt = `**${artist}** menempati posisi #${idx + 1} di chart Apple Music Indonesia lewat lagu *"${track}"* (${genre}).`;
    return {
      id: `apple-id-${song.id || idx}`,
      title,
      excerpt: `${artist} menempati posisi #${idx + 1} di chart Apple Music Indonesia lewat lagu "${track}" (${genre}).`,
      url: song.url || "",
      source: "Apple Music ID",
      category: "Releases",
      publishedAt: song.releaseDate
        ? new Date(song.releaseDate).toISOString()
        : new Date().toISOString(),
      imageUrl: art,
      body: [
        excerpt.replace(/\*\*/g, "").replace(/\*/g, ""),
        `Dirilis pada ${song.releaseDate || "minggu ini"} dan masuk jajaran lagu paling banyak diputar di Indonesia.`,
      ],
    };
  });
}

async function fetchRssFeedItems(
  name: string,
  feedUrl: string,
  category: string
): Promise<MusicFeedItem[]> {
  const res = await fetch(feedUrl, {
    headers: { "User-Agent": "Mozilla/5.0" },
    cache: "no-store",
    signal: AbortSignal.timeout(6_000),
  });
  if (!res.ok) return [];
  const xml = await res.text();
  const matches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g);
  const items: MusicFeedItem[] = [];

  for (const m of matches) {
    const block = m[1];
    const title = decodeEntities(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "");
    const link = (block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || "").trim();
    const pubRaw = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || "").trim();
    const rawDesc =
      block.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/)?.[1] ||
      block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ||
      "";
    const mediaUrl =
      block.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i)?.[1] ||
      block.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image\//i)?.[1] ||
      rawDesc.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i)?.[1] ||
      "";

    const cleanDesc = decodeEntities(rawDesc);
    if (!title || !link) continue;

    items.push({
      id: `radar-${name.toLowerCase()}-${items.length}-${Date.now()}`,
      title,
      excerpt: cleanDesc.slice(0, 220),
      url: link,
      source: name,
      category,
      publishedAt: pubRaw ? new Date(pubRaw).toISOString() : new Date().toISOString(),
      imageUrl: mediaUrl,
      body: cleanDesc ? [cleanDesc.slice(0, 900)] : [title],
    });

    if (items.length >= 6) break;
  }

  return items;
}

async function fetchRadarArticles(): Promise<MusicFeedItem[]> {
  const settled = await Promise.allSettled([
    fetchAppleMusicIdSongs(),
    fetchRssFeedItems("Pitchfork", "https://pitchfork.com/feed/feed-news/rss", "News"),
    fetchRssFeedItems("NME", "https://www.nme.com/news/music/feed", "News"),
    fetchRssFeedItems("Stereogum", "https://www.stereogum.com/feed/", "News"),
  ]);

  const out: MusicFeedItem[] = [];
  for (const r of settled) {
    if (r.status === "fulfilled") out.push(...r.value);
  }
  return out;
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const includeRadar = request.nextUrl.searchParams.get("includeRadar") === "1";

  try {
    const [sheetArticles, radarArticles] = await Promise.all([
      getLiveMusicNews(200),
      includeRadar ? fetchRadarArticles() : Promise.resolve([]),
    ]);

    if (!includeRadar || radarArticles.length === 0) {
      return NextResponse.json({ ok: true, articles: sheetArticles });
    }

    const seen = new Set(sheetArticles.map((a) => a.url || a.id));
    const merged = [...sheetArticles];
    for (const item of radarArticles) {
      const key = item.url || item.id;
      if (!seen.has(key)) {
        seen.add(key);
        merged.unshift(item);
      }
    }

    return NextResponse.json({ ok: true, articles: merged });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat feed artikel.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
