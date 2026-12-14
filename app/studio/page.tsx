import type { Metadata } from "next";

import { AdminLoginGate } from "@/components/social/admin-login-gate";
import { StudioWorkspace } from "@/components/studio/studio-workspace";
import { getSessionFromCookies } from "@/lib/auth/session";
import { getLiveMusicNews } from "@/lib/music-feed";

export const metadata: Metadata = {
  title: "Nawaknow Studio | Content Automation",
  description:
    "Generator otomatis IG Carousel, NAWRELEASE!, dan overlay Reels 9:16 dari feed artikel Nawaknow Media.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  const session = await getSessionFromCookies();
  if (!session || session.role !== "admin") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0C0F0A] px-4 py-12">
        <div className="w-full max-w-md">
          <AdminLoginGate />
        </div>
      </main>
    );
  }

  const articles = await getLiveMusicNews(200);

  return <StudioWorkspace articles={articles} />;
}
