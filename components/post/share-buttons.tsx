"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";

type ShareButtonsProps = {
  title: string;
  slug: string;
};

export function ShareButtons({ title, slug }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  function getArticleUrl(): string {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/posts/${slug}`;
    }
    return `/posts/${slug}`;
  }

  async function handleCopy() {
    const url = getArticleUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission is unavailable
    }
  }

  async function handleNativeShare() {
    const url = getArticleUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User cancelled or native share unavailable
      }
    }
    await handleCopy();
  }

  function handleWhatsApp() {
    const url = getArticleUrl();
    const text = encodeURIComponent(`${title}\n${url}`);
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border/80 py-3.5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Bagikan Artikel
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleWhatsApp}
          className="h-9 rounded-none px-3 text-xs uppercase tracking-wider"
        >
          WhatsApp
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="h-9 gap-1.5 rounded-none px-3 text-xs uppercase tracking-wider"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-primary" aria-hidden />
              Tersalin
            </>
          ) : (
            <>
              <Link2 className="size-3.5" aria-hidden />
              Salin Link
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleNativeShare}
          className="h-9 gap-1.5 rounded-none px-3 text-xs uppercase tracking-wider"
        >
          <Share2 className="size-3.5" aria-hidden />
          Share
        </Button>
      </div>
    </div>
  );
}
