import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";

const BLOCKED_IMG_PATTERN =
  /logo|icon|avatar|favicon|pixel|track|spacer|emoji|badge|button|1x1|doubleclick|ads|gravatar/i;

function isValidHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const targetUrl = request.nextUrl.searchParams.get("url")?.trim() || "";
  if (!isValidHttpUrl(targetUrl)) {
    return NextResponse.json({ images: [] });
  }

  try {
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      return NextResponse.json({ images: [] });
    }

    const html = await res.text();
    const base = new URL(targetUrl);
    const seen = new Set<string>();
    const images: string[] = [];

    const pushUrl = (rawSrc: string) => {
      const cleaned = rawSrc.trim().replace(/&amp;/g, "&");
      if (!cleaned || cleaned.startsWith("data:") || cleaned.endsWith(".svg")) {
        return;
      }
      if (BLOCKED_IMG_PATTERN.test(cleaned)) return;
      try {
        const abs = new URL(cleaned, base).toString();
        if (!abs.startsWith("http")) return;
        const key = abs.split("?")[0];
        if (seen.has(key)) return;
        seen.add(key);
        images.push(abs);
      } catch {
        // ignore invalid URL
      }
    };

    const ogMatch = html.match(
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i
    );
    if (ogMatch?.[1]) pushUrl(ogMatch[1]);

    // Prefer images inside <article> or <main> if present
    const articleBlock =
      html.match(/<article[\s\S]*?<\/article>/i)?.[0] ||
      html.match(/<main[\s\S]*?<\/main>/i)?.[0] ||
      html;

    const imgMatches = articleBlock.matchAll(
      /<img[^>]+(?:data-src|data-lazy-src|src)=["']([^"']+)["'][^>]*>/gi
    );
    for (const m of imgMatches) {
      const tag = m[0];
      const src = m[1];
      const widthMatch = tag.match(/\bwidth=["']?(\d+)/i);
      if (widthMatch && Number(widthMatch[1]) < 220) continue;
      pushUrl(src);
      if (images.length >= 6) break;
    }

    return NextResponse.json({ images });
  } catch {
    return NextResponse.json({ images: [] });
  }
}
