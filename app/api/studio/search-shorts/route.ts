import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function getBinaryEnv() {
  const currentPath = process.env.PATH || "";
  const extraPaths = ["/opt/homebrew/bin", "/usr/local/bin"];
  const merged = [...extraPaths, currentPath].filter(Boolean).join(":");
  return { ...process.env, PATH: merged };
}

export interface ShortSearchItem {
  id: string;
  url: string;
  title: string;
  duration: number;
  viewCount: number;
  uploader: string;
  thumbnail: string;
}

export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get("q")?.trim() || "";
  const baseQuery = rawQuery || "konser musik indonesia viral";
  const searchTerm = /\bshorts\b|#shorts/i.test(baseQuery)
    ? baseQuery
    : `${baseQuery} #shorts`;

  try {
    const { stdout } = await execFileAsync(
      "yt-dlp",
      [
        "--flat-playlist",
        "--no-warnings",
        "--print",
        "%(id)s\t%(duration)s\t%(view_count)s\t%(uploader)s\t%(uploader_id)s\t%(title)s",
        `ytsearch25:${searchTerm}`,
      ],
      {
        env: getBinaryEnv(),
        timeout: 25000,
        maxBuffer: 4 * 1024 * 1024,
      }
    );

    const parsed: ShortSearchItem[] = stdout
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const [
          id = "",
          durationRaw = "0",
          viewRaw = "0",
          uploader = "",
          uploaderId = "",
          title = "",
        ] = line.split("\t");

        const duration = Number(durationRaw) || 0;
        const viewCount = Number(viewRaw) || 0;
        const cleanUploader =
          (uploaderId && uploaderId !== "NA" ? uploaderId : "") ||
          (uploader && uploader !== "NA" ? uploader : "YouTube Creator");

        return {
          id: id.trim(),
          url: `https://www.youtube.com/shorts/${id.trim()}`,
          title: title && title !== "NA" ? title.trim() : "YouTube Shorts",
          duration,
          viewCount,
          uploader: cleanUploader.trim(),
          thumbnail: `https://i.ytimg.com/vi/${id.trim()}/hqdefault.jpg`,
        };
      })
      .filter((item) => item.id && item.duration > 0);

    // Prioritize true short-form vertical durations (<= 90s), fallback <= 180s
    let shortsOnly = parsed.filter((item) => item.duration <= 90);
    if (shortsOnly.length === 0) {
      shortsOnly = parsed.filter((item) => item.duration <= 180);
    }
    if (shortsOnly.length === 0) {
      shortsOnly = parsed;
    }

    // Sort by highest views (most viral first)
    shortsOnly.sort((a, b) => b.viewCount - a.viewCount);

    return NextResponse.json({
      query: baseQuery,
      items: shortsOnly.slice(0, 12),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mencari YouTube Shorts.";
    console.error("[studio/search-shorts] yt-dlp error:", message);
    return NextResponse.json(
      {
        error:
          "Gagal mencari video Shorts. Pastikan yt-dlp tersedia (localhost) dan koneksi internet aktif.",
      },
      { status: 500 }
    );
  }
}
