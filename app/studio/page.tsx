import type { Metadata } from "next";

import { getLiveMusicNews } from "@/lib/music-feed";
import { StudioWorkspace } from "@/components/studio/studio-workspace";

export const metadata: Metadata = {
  title: "Nawaknow Studio | Content Automation",
  description:
    "Generator otomatis IG Carousel, NAWRELEASE!, dan overlay Reels 9:16 dari feed artikel Nawaknow Media.",
};

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const articles = await getLiveMusicNews(200);

  return <StudioWorkspace articles={articles} />;
}
