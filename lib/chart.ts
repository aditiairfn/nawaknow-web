import type { ChartEntry } from "@/lib/studio/presets";

const SPOTIFY_TOP50_ID_EMBED =
  "https://open.spotify.com/embed/playlist/37i9dQZEVXbObFQZ3JLcXt";
const APPLE_TOP25_ID_URL =
  "https://rss.marketingtools.apple.com/api/v2/id/music/most-played/25/songs.json";

async function fetchSpotifyTrackThumb(
  uri: string,
  fresh = false
): Promise<string> {
  const trackId = uri.split(":").pop()?.trim();
  if (!trackId) return "";
  try {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
      `https://open.spotify.com/track/${trackId}`
    )}`;
    const res = await fetch(oembedUrl, {
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 3600 } }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return "";
    const json = (await res.json()) as { thumbnail_url?: string };
    return (json.thumbnail_url || "").replace(
      "ab67616d00001e02",
      "ab67616d0000b273"
    );
  } catch {
    return "";
  }
}

export async function fetchSpotifyTop5(fresh = false): Promise<ChartEntry[]> {
  const res = await fetch(SPOTIFY_TOP50_ID_EMBED, {
    headers: { "User-Agent": "Mozilla/5.0" },
    ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 1800 } }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) {
    throw new Error(`Spotify embed HTTP ${res.status}`);
  }
  const html = await res.text();
  const nextDataMatch = html.match(
    /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/
  );
  if (!nextDataMatch) {
    throw new Error("Gagal membaca data Spotify Top 50 Indonesia.");
  }

  const parsed = JSON.parse(nextDataMatch[1]) as {
    props?: {
      pageProps?: {
        state?: {
          data?: {
            entity?: {
              trackList?: {
                uri?: string;
                title?: string;
                subtitle?: string;
              }[];
            };
          };
        };
      };
    };
  };

  const tracks =
    parsed.props?.pageProps?.state?.data?.entity?.trackList?.slice(0, 5) || [];
  if (tracks.length === 0) {
    throw new Error("Daftar lagu Spotify Top 50 Indonesia kosong.");
  }

  const thumbs = await Promise.all(
    tracks.map((t) =>
      t.uri ? fetchSpotifyTrackThumb(t.uri, fresh) : Promise.resolve("")
    )
  );

  return tracks.map((t, idx) => ({
    rank: idx + 1,
    track: t.title?.trim() || "Judul Lagu",
    artist: t.subtitle?.trim() || "Artis",
    genre: "Spotify ID",
    imageUrl: thumbs[idx] || "",
  }));
}

export async function fetchAppleTop5(fresh = false): Promise<ChartEntry[]> {
  const res = await fetch(APPLE_TOP25_ID_URL, {
    ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 1800 } }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) {
    throw new Error(`Apple Music RSS HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    feed?: {
      results?: {
        artistName?: string;
        name?: string;
        artworkUrl100?: string;
        genres?: { name?: string }[];
      }[];
    };
  };

  const songs = (json.feed?.results || []).slice(0, 5);
  return songs.map((song, idx) => ({
    rank: idx + 1,
    artist: song.artistName?.trim() || "Artis",
    track: song.name?.trim() || "Judul Lagu",
    genre: song.genres?.[0]?.name?.trim() || "Musik",
    imageUrl: (song.artworkUrl100 || "").replace(
      /\/\d+x\d+bb\./,
      "/1080x1080bb."
    ),
  }));
}

export async function getPublicTop5Chart(): Promise<{
  sourceLabel: string;
  entries: ChartEntry[];
}> {
  try {
    const entries = await fetchSpotifyTop5();
    if (entries.length > 0) {
      return { sourceLabel: "Spotify ID", entries };
    }
  } catch {
    // Fallback to Apple Music RSS
  }

  try {
    const entries = await fetchAppleTop5();
    if (entries.length > 0) {
      return { sourceLabel: "Apple Music ID", entries };
    }
  } catch {
    // Return empty cleanly
  }

  return { sourceLabel: "", entries: [] };
}
