import Image from "next/image";

import { AdSlot } from "@/components/ads/ad-slot";
import { getSponsorAdForPlacement, type AdPlacement } from "@/lib/ads";
import { cn } from "@/lib/utils";

type HybridAdBannerProps = {
  placement: AdPlacement;
  adsenseSlot?: string;
  adsenseFormat?: "auto" | "horizontal" | "rectangle" | "vertical";
  className?: string;
};

export async function HybridAdBanner({
  placement,
  adsenseSlot,
  adsenseFormat = "auto",
  className,
}: HybridAdBannerProps) {
  const sponsor = await getSponsorAdForPlacement(placement);

  if (sponsor) {
    return (
      <a
        href={sponsor.targetUrl}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className={cn(
          "group block overflow-hidden rounded-xl border border-border/80 bg-card transition-colors hover:border-primary/60",
          className
        )}
      >
        <div
          className={cn(
            "relative w-full overflow-hidden bg-muted",
            placement === "sidebar" ? "aspect-[4/3]" : "aspect-[21/6] min-h-[120px]"
          )}
        >
          <Image
            src={sponsor.imageUrl}
            alt={sponsor.title}
            fill
            sizes={
              placement === "sidebar"
                ? "(max-width: 1024px) 100vw, 380px"
                : "(max-width: 1280px) 100vw, 1200px"
            }
            quality={80}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <span className="absolute top-2.5 left-2.5 rounded bg-background/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground backdrop-blur">
            {sponsor.badge}
          </span>
        </div>
      </a>
    );
  }

  return (
    <AdSlot
      slot={adsenseSlot}
      format={adsenseFormat}
      className={className}
    />
  );
}
