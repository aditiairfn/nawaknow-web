import { NextResponse } from "next/server";

import { getLiveMusicNews } from "@/lib/music-feed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const articles = await getLiveMusicNews(200);
    return NextResponse.json({ articles });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat feed artikel.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
