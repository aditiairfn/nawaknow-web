import type { Metadata } from "next";

import { AdminLoginGate } from "@/components/social/admin-login-gate";
import { StudioWorkspace } from "@/components/studio/studio-workspace";
import { getSessionFromCookies } from "@/lib/auth/session";
import { getLiveMusicNews } from "@/lib/music-feed";
import { isStudioDryRunActive } from "@/lib/studio/dry-run";

export const metadata: Metadata = {
  title: "Nawaknow Studio | Content Automation",
  description:
    "Generator otomatis IG Carousel, NAWRELEASE!, dan overlay Reels 9:16 dari feed artikel Nawaknow Media.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  let dryRun = false;
  try {
    dryRun = isStudioDryRunActive();
  } catch (err) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0C0F0A] px-4 py-12 text-white">
        <div className="max-w-md border border-red-500/40 bg-[#161A12] p-6 text-sm">
          <p className="font-bold text-red-400">Konfigurasi Tidak Valid</p>
          <p className="mt-2 text-white/80">
            {err instanceof Error
              ? err.message
              : "STUDIO_DRY_RUN tidak boleh aktif di lingkungan production."}
          </p>
        </div>
      </main>
    );
  }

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

  return <StudioWorkspace articles={articles} dryRun={dryRun} />;
}
