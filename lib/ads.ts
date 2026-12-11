export type AdPlacement = "home" | "sidebar" | "article";

export interface SheetSponsorAd {
  placement: AdPlacement | "all";
  title: string;
  imageUrl: string;
  targetUrl: string;
  badge: string;
}

const ACTIVE_FLAGS = new Set(["YES", "TRUE", "1", "ACTIVE", "ON"]);

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      row.push(current.trim());
      current = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(current.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      current = "";
    } else {
      current += char;
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

function buildAdsSheetUrl(csvUrl: string): string | null {
  try {
    const parsed = new URL(csvUrl);
    const match = parsed.pathname.match(/\/spreadsheets\/d\/(?!e\/)([a-zA-Z0-9_-]+)/);
    if (!match) return null;
    return `${parsed.origin}/spreadsheets/d/${match[1]}/gviz/tq?tqx=out:csv&sheet=Ads`;
  } catch {
    return null;
  }
}

function safeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    return new URL(trimmed).toString();
  } catch {
    return null;
  }
}

export async function getActiveSheetAds(): Promise<SheetSponsorAd[]> {
  const csvUrl = process.env.NAWAKNOW_SHEET_CSV_URL?.trim();
  if (!csvUrl) return [];

  const adsUrl = buildAdsSheetUrl(csvUrl);
  if (!adsUrl) return [];

  try {
    const res = await fetch(adsUrl, { next: { revalidate: 60 } });
    if (!res.ok) return [];

    const text = await res.text();
    if (text.trim().startsWith("<!DOCTYPE html") || text.trim().startsWith("<html")) {
      return [];
    }

    const rows = parseCsvRows(text);
    if (rows.length < 2) return [];

    const header = rows[0].map((h) => h.trim().toLowerCase());
    const colIdx = (name: string, fallback: number) => {
      const i = header.indexOf(name);
      return i !== -1 ? i : fallback;
    };

    const activeIdx = colIdx("active", 0);
    const placementIdx = colIdx("placement", 1);
    const titleIdx = colIdx("title", 2);
    const imageIdx = colIdx("imageurl", 3);
    const targetIdx = colIdx("targeturl", 4);
    const badgeIdx = colIdx("badge", 5);

    const ads: SheetSponsorAd[] = [];

    for (const cols of rows.slice(1)) {
      const active = (cols[activeIdx] || "").trim().toUpperCase();
      if (!ACTIVE_FLAGS.has(active)) continue;

      const imageUrl = safeHttpUrl(cols[imageIdx] || "");
      const targetUrl = safeHttpUrl(cols[targetIdx] || "");
      if (!imageUrl || !targetUrl) continue;

      const rawPlacement = (cols[placementIdx] || "all").trim().toLowerCase();
      const placement: SheetSponsorAd["placement"] =
        rawPlacement === "home" ||
        rawPlacement === "sidebar" ||
        rawPlacement === "article"
          ? rawPlacement
          : "all";

      ads.push({
        placement,
        title: (cols[titleIdx] || "Sponsored Partner").trim(),
        imageUrl,
        targetUrl,
        badge: (cols[badgeIdx] || "Sponsored").trim(),
      });
    }

    return ads;
  } catch {
    return [];
  }
}

export async function getSponsorAdForPlacement(
  placement: AdPlacement
): Promise<SheetSponsorAd | null> {
  const ads = await getActiveSheetAds();
  return (
    ads.find((ad) => ad.placement === placement) ??
    ads.find((ad) => ad.placement === "all") ??
    null
  );
}
