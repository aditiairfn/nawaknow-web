"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

type AspectRatio = "video" | "square" | "wide";

const aspectClasses: Record<AspectRatio, string> = {
  video: "aspect-video",
  square: "aspect-square",
  wide: "aspect-video",
};

const sizeHints: Record<AspectRatio, string> = {
  square: "(max-width: 640px) 160px, 280px",
  video: "(max-width: 768px) 100vw, (max-width: 1280px) 60vw, 960px",
  wide: "(max-width: 768px) 100vw, 1200px",
};

type ImagePlaceholderProps = {
  aspectRatio?: AspectRatio;
  className?: string;
  src?: string;
  alt?: string;
  priority?: boolean;
};

export function ImagePlaceholder({
  aspectRatio = "video",
  className,
  src,
  alt,
  priority = false,
}: ImagePlaceholderProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div
        className={cn(
          "relative w-full shrink-0 overflow-hidden rounded-md border bg-muted",
          aspectClasses[aspectRatio],
          className
        )}
      >
        <Image
          src={src}
          alt={alt || "Nawaknow Media"}
          fill
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
          sizes={sizeHints[aspectRatio]}
          quality={85}
          onError={() => setFailed(true)}
          style={{ imageOrientation: "from-image" }}
          className="object-cover object-[center_25%] transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt || "Nawaknow Media"}
      className={cn(
        "flex w-full shrink-0 items-center justify-center rounded-md border border-dashed border-muted-foreground/30 bg-muted/60 text-xs font-medium text-muted-foreground",
        aspectClasses[aspectRatio],
        className
      )}
    >
      Nawaknow Media
    </div>
  );
}
