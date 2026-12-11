import { NextResponse } from "next/server";

import { getLiveMusicNewsWithMeta } from "@/lib/music-feed";

export async function GET() {
  const { items, sheetCount, rssCount, sheetError } =
    await getLiveMusicNewsWithMeta(15);

  return NextResponse.json({
    count: items.length,
    sheetConnected: Boolean(process.env.NAWAKNOW_SHEET_CSV_URL),
    sheetCount,
    rssCount,
    ...(sheetError ? { sheetError } : {}),
    items,
  });
}
