import type { PostDetail } from "@/lib/types/post";

type ArticleBodyProps = {
  post: PostDetail;
};

function formatLinkLabel(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes("youtu.be") || lower.includes("youtube.com")) {
    return "Tonton / Dengarkan di YouTube ↗";
  }
  if (lower.includes("open.spotify.com")) {
    return "Dengarkan di Spotify ↗";
  }
  if (lower.includes("music.apple.com")) {
    return "Dengarkan di Apple Music ↗";
  }
  if (lower.includes("instagram.com")) {
    return "Lihat di Instagram ↗";
  }
  try {
    return new URL(url).hostname.replace(/^www\./, "") + " ↗";
  } catch {
    return "Buka tautan ↗";
  }
}

function renderParagraphWithLinks(text: string) {
  const parts = text.split(/(https?:\/\/[^\s)>\]]+)/gi);
  return parts.map((part, i) => {
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="font-sans text-sm font-medium text-primary underline underline-offset-4 transition-opacity hover:opacity-80"
        >
          {formatLinkLabel(part)}
        </a>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function extractEmbedMedia(
  body: string[]
): { type: "youtube" | "spotify"; embedUrl: string } | null {
  const joined = body.join(" ");
  const urls = joined.match(/https?:\/\/[^\s)>\]]+/gi) || [];

  for (const rawUrl of urls) {
    const ytMatch = rawUrl.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
    );
    if (ytMatch?.[1]) {
      return {
        type: "youtube",
        embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
      };
    }

    const spotifyMatch = rawUrl.match(
      /open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/i
    );
    if (spotifyMatch?.[1] && spotifyMatch?.[2]) {
      return {
        type: "spotify",
        embedUrl: `https://open.spotify.com/embed/${spotifyMatch[1].toLowerCase()}/${spotifyMatch[2]}?utm_source=generator&theme=0`,
      };
    }
  }

  return null;
}

export function ArticleBody({ post }: ArticleBodyProps) {
  const media = extractEmbedMedia(post.body);

  return (
    <div className="space-y-8">
      <div className="max-w-none font-serif">
        {post.body.map((paragraph, index) => {
          const isLead = index === 0 && /^[A-Za-zÀ-ÿ]/.test(paragraph.trim());
          return (
            <p
              key={index}
              className={
                isLead
                  ? "mb-6 text-[1.0625rem] leading-[1.75] text-foreground sm:text-[1.1875rem] sm:leading-[1.75] sm:first-letter:float-left sm:first-letter:mr-3 sm:first-letter:mt-1 sm:first-letter:font-heading sm:first-letter:text-5xl sm:first-letter:font-bold sm:first-letter:leading-[0.86] sm:first-letter:text-primary"
                  : "mb-5 text-base leading-[1.78] text-foreground/90 last:mb-0 sm:text-[1.0625rem] sm:leading-[1.82]"
              }
            >
              {renderParagraphWithLinks(paragraph)}
            </p>
          );
        })}
      </div>

      {media ? (
        <div className="overflow-hidden border border-border bg-card">
          {media.type === "youtube" ? (
            <div className="aspect-video w-full">
              <iframe
                src={media.embedUrl}
                title={post.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <iframe
              src={media.embedUrl}
              title={post.title}
              height={152}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="w-full border-0"
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
