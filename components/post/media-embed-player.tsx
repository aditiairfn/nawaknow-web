function getSpotifyEmbedUrl(rawUrl: string): string | null {
  const match = rawUrl.match(
    /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([a-zA-Z0-9]+)/i
  );
  if (!match) return null;
  const [, type, id] = match;
  return `https://open.spotify.com/embed/${type.toLowerCase()}/${id}?utm_source=generator&theme=0`;
}

function getYoutubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    let videoId = "";
    if (host.includes("youtu.be")) {
      videoId = u.pathname.replace(/^\/+/, "").split("/")[0] || "";
    } else if (host.includes("youtube.com")) {
      if (u.pathname.startsWith("/shorts/")) {
        videoId = u.pathname.split("/")[2] || "";
      } else if (u.pathname.startsWith("/embed/")) {
        videoId = u.pathname.split("/")[2] || "";
      } else {
        videoId = u.searchParams.get("v") || "";
      }
    }
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

export function MediaEmbedPlayer({
  url,
  title,
}: {
  url?: string;
  title: string;
}) {
  if (!url) return null;

  const spotifyEmbed = getSpotifyEmbedUrl(url);
  if (spotifyEmbed) {
    const isCompact = /\/(track|episode)\//i.test(spotifyEmbed);
    return (
      <div className="overflow-hidden rounded-xl border bg-card">
        <iframe
          src={spotifyEmbed}
          title={`Spotify Player — ${title}`}
          width="100%"
          height={isCompact ? 152 : 352}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="block w-full border-0"
        />
      </div>
    );
  }

  const ytEmbed = getYoutubeEmbedUrl(url);
  if (ytEmbed) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl border bg-black">
        <iframe
          src={ytEmbed}
          title={`YouTube Player — ${title}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          className="h-full w-full border-0"
        />
      </div>
    );
  }

  return null;
}
