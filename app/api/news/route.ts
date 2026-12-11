import { NextResponse } from "next/server";

import { fetchFromGoogleSheetCsv } from "@/lib/music-feed";

export async function GET() {
  const { items, error } = await fetchFromGoogleSheetCsv();
  const sliced = items.slice(0, 15);

  return NextResponse.json({
    count: sliced.length,
    sheetConnected: Boolean(process.env.NAWAKNOW_SHEET_CSV_URL),
    sheetCount: items.length,
    ...(error ? { sheetError: error } : {}),
    items: sliced,
  });
}
