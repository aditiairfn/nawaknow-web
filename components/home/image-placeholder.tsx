"use client";

import Image, { type ImageLoader } from "next/image";
import { useState } from "react";
import { ImageIcon } from "lucide-react";

import { cn } from "@/lib/utils";

function extractGoogleDriveId(url: string): string | null {
  const thumbMatch = url.match(/drive\.google\.com\/thumbnail\?(?:.*&)?id=([^&]+)/i);
  if (thumbMatch) return thumbMatch[1];
  const lh3Match = url.match(/lh3\.googleusercontent\.com\/d\/([^=/\?]+)/i);
  return lh3Match ? lh3Match[1] : null;
}

const googleDriveLoader: ImageLoader = ({ src, width }) => {
  const id = extractGoogleDriveId(src);
  if (!id) return src;
  const clamped = Math.min(Math.max(width, 256), 750);
  const q = clamped >= 640 ? 65 : 60;
  return `https://lh3.googleusercontent.com/d/${id}=w${clamped}-rj-l${q}`;
};

type AspectRatio = "video" | "square" | "wide";

const aspectClasses: Record<AspectRatio, string> = {
  video: "aspect-video",
  square: "aspect-square",
  wide: "aspect-video",
};

const sizeHints: Record<AspectRatio, string> = {
  square: "(max-width: 640px) 45vw, 240px",
  video: "(max-width: 640px) 384px, (max-width: 1024px) 46vw, 420px",
  wide: "(max-width: 768px) 92vw, 750px",
};

type ImagePlaceholderProps = {
  aspectRatio?: AspectRatio;
  className?: string;
  src?: string;
  alt?: string;
  category?: string;
  priority?: boolean;
};

export function ImagePlaceholder({
  aspectRatio = "video",
  className,
  src,
  alt,
  category,
  priority = false,
}: ImagePlaceholderProps) {
  const [useDirectImg, setUseDirectImg] = useState(false);
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div
        className={cn(
          "relative w-full shrink-0 overflow-hidden rounded-md border bg-neutral-900",
          aspectClasses[aspectRatio],
          className
        )}
      >
        {useDirectImg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt || "Nawaknow Media"}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? "sync" : "async"}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            style={{ imageOrientation: "from-image" }}
            className="h-full w-full object-cover object-[center_25%] transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <Image
            src={src}
            alt={alt || "Nawaknow Media"}
            fill
            loader={extractGoogleDriveId(src) ? googleDriveLoader : undefined}
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? "sync" : "async"}
            fetchPriority={priority ? "high" : undefined}
            sizes={priority ? "(max-width: 640px) 380px, (max-width: 1024px) 640px, 750px" : sizeHints[aspectRatio]}
            quality={70}
            referrerPolicy="no-referrer"
            onError={() => setUseDirectImg(true)}
            style={{ imageOrientation: "from-image" }}
            className="object-cover object-[center_25%] transition-transform duration-300 group-hover:scale-[1.02]"
          />
        )}
      </div>
    );
  }

  const initial = category?.trim().slice(0, 1).toUpperCase();

  return (
    <div
      role="img"
      aria-label={alt || "Nawaknow Media"}
      className={cn(
        "flex w-full shrink-0 flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-neutral-700 bg-neutral-900 text-xs font-medium text-neutral-400",
        aspectClasses[aspectRatio],
        className
      )}
    >
      <ImageIcon className="size-5 text-neutral-400" aria-hidden />
      {initial ? (
        <span className="text-[11px] font-semibold uppercase tracking-widest text-neutral-400">
          {initial}
        </span>
      ) : null}
    </div>
  );
}
