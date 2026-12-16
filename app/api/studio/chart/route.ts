import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import { fetchAppleTop5, fetchSpotifyTop5 } from "@/lib/chart";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const source =
    request.nextUrl.searchParams.get("source") === "apple" ? "apple" : "spotify";

  try {
    const entries =
      source === "spotify"
        ? await fetchSpotifyTop5(true)
        : await fetchAppleTop5(true);

    return NextResponse.json({
      ok: true,
      source:
        source === "spotify"
          ? "Spotify Top 50 Indonesia"
          : "Apple Music Top Songs Indonesia",
      entries,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat chart musik" },
      { status: 500 }
    );
  }
}
