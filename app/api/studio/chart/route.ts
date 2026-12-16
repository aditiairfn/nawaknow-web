import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import {
  fetchAppleTop5,
  fetchSpotifyTop5,
  getWeeklyChartPeriodLabel,
} from "@/lib/chart";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sourceParam = request.nextUrl.searchParams.get("source") || "spotify";
  const fresh = request.nextUrl.searchParams.get("fresh") === "1";
  const weekLabel = getWeeklyChartPeriodLabel();
  const fetchedAt = new Date().toISOString();

  try {
    if (sourceParam === "both") {
      const [spResult, apResult] = await Promise.allSettled([
        fetchSpotifyTop5(fresh),
        fetchAppleTop5(fresh),
      ]);
      const spEntries = spResult.status === "fulfilled" ? spResult.value : [];
      const apEntries = apResult.status === "fulfilled" ? apResult.value : [];
      const spError =
        spResult.status === "rejected"
          ? spResult.reason instanceof Error
            ? spResult.reason.message
            : "Sumber Spotify tidak terbaca"
          : undefined;
      const apError =
        apResult.status === "rejected"
          ? apResult.reason instanceof Error
            ? apResult.reason.message
            : "Sumber Apple Music tidak terbaca"
          : undefined;

      const errors =
        spError || apError
          ? {
              ...(spError ? { spotify: spError } : {}),
              ...(apError ? { apple: apError } : {}),
            }
          : undefined;

      if (spEntries.length === 0 && apEntries.length === 0) {
        return NextResponse.json(
          {
            ok: false,
            weekLabel,
            fetchedAt,
            error: spError || apError || "Gagal memuat chart musik",
            errors,
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        weekLabel,
        fetchedAt,
        spotify: {
          source: "Spotify Top 5 Indonesia",
          entries: spEntries,
        },
        apple: {
          source: "Apple Music Top Songs Indonesia",
          entries: apEntries,
        },
        errors,
      });
    }

    const source = sourceParam === "apple" ? "apple" : "spotify";
    const entries =
      source === "spotify"
        ? await fetchSpotifyTop5(fresh)
        : await fetchAppleTop5(fresh);

    return NextResponse.json({
      ok: true,
      weekLabel,
      fetchedAt,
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
