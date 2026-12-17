import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const execFileAsync = promisify(execFile);

const VIDEO_DIR = "/tmp/nawa-studio-videos";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getBinaryEnv() {
  const currentPath = process.env.PATH || "";
  const nodeBin = path.dirname(process.execPath);
  const extraPaths = [nodeBin, "/opt/homebrew/bin", "/usr/local/bin"];
  const merged = [...extraPaths, currentPath].filter(Boolean).join(":");
  return { ...process.env, PATH: merged };
}

async function resolveYtDlpBinary(): Promise<string> {
  for (const candidate of ["/opt/homebrew/bin/yt-dlp", "/usr/local/bin/yt-dlp"]) {
    const exists = await stat(candidate).catch(() => null);
    if (exists) return candidate;
  }
  return "yt-dlp";
}

async function resolveFfprobeBinary(): Promise<string> {
  for (const candidate of [
    "/opt/homebrew/bin/ffprobe",
    "/usr/local/bin/ffprobe",
    "/usr/bin/ffprobe",
  ]) {
    const exists = await stat(candidate).catch(() => null);
    if (exists) return candidate;
  }
  return "ffprobe";
}

async function hasAudioStream(filePath: string): Promise<boolean> {
  try {
    const ffprobeBin = await resolveFfprobeBinary();
    const { stdout } = await execFileAsync(
      ffprobeBin,
      [
        "-v",
        "error",
        "-select_streams",
        "a",
        "-show_entries",
        "stream=index",
        "-of",
        "csv=p=0",
        filePath,
      ],
      { env: getBinaryEnv(), timeout: 10_000 }
    );
    return stdout.trim().length > 0;
  } catch {
    return true;
  }
}

function formatUploaderHandle(
  uploaderId: string,
  uploader: string,
  channel: string,
  webpageUrl = ""
): string {
  const urlHandle = webpageUrl.match(/\/@([a-zA-Z0-9._]{2,40})/)?.[1];
  if (urlHandle) return `@${urlHandle}`;

  const nonNumericId =
    uploaderId && uploaderId !== "NA" && !/^\d+$/.test(uploaderId.trim())
      ? uploaderId
      : "";
  const raw =
    nonNumericId ||
    (uploader && uploader !== "NA" ? uploader : "") ||
    (channel && channel !== "NA" ? channel : "");

  const cleaned = raw.trim();
  if (!cleaned) return "";
  if (cleaned.startsWith("@")) return cleaned;
  if (!/\s/.test(cleaned)) return `@${cleaned}`;
  return cleaned;
}

function parseTimestampSeconds(raw?: string): number | null {
  const cleaned = (raw || "").trim();
  if (!cleaned) return null;
  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    const val = Number(cleaned);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }
  const parts = cleaned.split(":").map((p) => Number(p));
  if (parts.some((p) => Number.isNaN(p) || p < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

async function fetchTikTokViaPublicApi(
  tiktokUrl: string,
  outPath: string
): Promise<{ uploaderHandle: string; title: string } | null> {
  const apiUrl = `https://www.tikwm.com/api/?url=${encodeURIComponent(tiktokUrl)}`;
  const res = await fetch(apiUrl, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) return null;

  const json = (await res.json()) as {
    code?: number;
    data?: {
      play?: string;
      wmplay?: string;
      title?: string;
      author?: { unique_id?: string; nickname?: string };
    };
  };

  const videoSrc = json.data?.play || json.data?.wmplay;
  if (json.code !== 0 || !videoSrc) return null;

  const videoRes = await fetch(videoSrc, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!videoRes.ok) return null;

  const arrayBuf = await videoRes.arrayBuffer();
  if (arrayBuf.byteLength === 0) return null;
  await writeFile(outPath, Buffer.from(arrayBuf));

  const uniqueId = json.data?.author?.unique_id?.trim();
  const nickname = json.data?.author?.nickname?.trim();
  const uploaderHandle = uniqueId
    ? uniqueId.startsWith("@")
      ? uniqueId
      : `@${uniqueId}`
    : nickname || "";

  return {
    uploaderHandle,
    title: json.data?.title?.trim() || "",
  };
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  let body: { url?: string; startTime?: string; endTime?: string };
  try {
    body = (await request.json()) as {
      url?: string;
      startTime?: string;
      endTime?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawUrl = body.url?.trim() || "";
  if (!rawUrl) {
    return NextResponse.json({ error: "Link video wajib diisi." }, { status: 400 });
  }

  const startSec = parseTimestampSeconds(body.startTime);
  const endSec = parseTimestampSeconds(body.endTime);
  if (
    (body.startTime?.trim() && startSec === null) ||
    (body.endTime?.trim() && endSec === null)
  ) {
    return NextResponse.json(
      { error: "Format waktu potong harus detik atau MM:SS (contoh 01:15)." },
      { status: 400 }
    );
  }
  if (startSec !== null && endSec !== null && endSec <= startSec) {
    return NextResponse.json(
      { error: "Waktu selesai harus lebih besar dari waktu mulai." },
      { status: 400 }
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Format link tidak valid." }, { status: 400 });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return NextResponse.json({ error: "Protokol URL harus http/https." }, { status: 400 });
  }

  const host = parsed.hostname.toLowerCase();
  const isPrivateHost =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);

  if (isPrivateHost) {
    return NextResponse.json(
      { error: "URL tidak valid." },
      { status: 400 }
    );
  }

  const id = crypto.randomUUID();
  await mkdir(VIDEO_DIR, { recursive: true });
  const outPath = path.join(VIDEO_DIR, `${id}.mp4`);

  try {
    const ytDlpBin = await resolveYtDlpBinary();
    const ytDlpArgs = [
      "--no-playlist",
      "--no-warnings",
      "--print",
      "%(.{uploader_id,uploader,channel,webpage_url,title,description})j",
      "--no-simulate",
      "-f",
      "bv*[height<=1920][ext=mp4]+ba[ext=m4a]/bv*[height<=1920][ext=mp4]+ba/b[ext=mp4][acodec!=none]/bv*+ba/b",
      "--merge-output-format",
      "mp4",
    ];

    if (startSec !== null || endSec !== null) {
      const rangeStart = startSec ?? 0;
      const rangeEnd = endSec !== null ? String(endSec) : "inf";
      ytDlpArgs.push(
        "--download-sections",
        `*${rangeStart}-${rangeEnd}`,
        "--force-keyframes-at-cuts"
      );
    }

    ytDlpArgs.push("-o", outPath, parsed.toString());

    const { stdout } = await execFileAsync(ytDlpBin, ytDlpArgs, {
      env: getBinaryEnv(),
      timeout: 90000,
      maxBuffer: 4 * 1024 * 1024,
    });

    const lastLine =
      stdout
        .trim()
        .split(/\r?\n/)
        .filter((l) => l.trim().startsWith("{"))
        .pop() || "";

    let meta: {
      uploader_id?: string;
      uploader?: string;
      channel?: string;
      webpage_url?: string;
      title?: string;
      description?: string;
    } = {};
    if (lastLine) {
      try {
        meta = JSON.parse(lastLine) as typeof meta;
      } catch {
        // ignore JSON parse error
      }
    }

    const uploaderHandle = formatUploaderHandle(
      meta.uploader_id || "",
      meta.uploader || "",
      meta.channel || "",
      meta.webpage_url || parsed.toString()
    );
    const rawDesc = (meta.description || "").trim();
    const rawTitle = (meta.title || "").trim();
    const title =
      rawDesc && (!rawTitle || /^TikTok video #/i.test(rawTitle))
        ? rawDesc
        : rawTitle || rawDesc;

    const fileInfo = await stat(outPath).catch(() => null);
    if (!fileInfo || fileInfo.size === 0) {
      return NextResponse.json(
        { error: "Video gagal disimpan oleh yt-dlp." },
        { status: 500 }
      );
    }

    if (host.includes("tiktok.com") && !(await hasAudioStream(outPath))) {
      try {
        const fallback = await fetchTikTokViaPublicApi(
          parsed.toString(),
          outPath
        );
        if (fallback) {
          return NextResponse.json({
            id,
            videoUrl: `/api/studio/fetch-video?id=${id}`,
            uploaderHandle: fallback.uploaderHandle || uploaderHandle,
            title: fallback.title || (title !== "NA" ? title : ""),
          });
        }
      } catch (fallbackErr) {
        console.error(
          "[studio/fetch-video] TikTok audio fallback failed:",
          fallbackErr
        );
      }
    }

    return NextResponse.json({
      id,
      videoUrl: `/api/studio/fetch-video?id=${id}`,
      uploaderHandle,
      title: title !== "NA" ? title : "",
    });
  } catch (err) {
    const stderrText =
      typeof err === "object" && err !== null && "stderr" in err
        ? String((err as { stderr?: string }).stderr || "")
        : "";
    const message =
      err instanceof Error ? err.message : "Gagal mengunduh video.";
    const isEnoent =
      message.includes("ENOENT") ||
      (typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code?: string }).code === "ENOENT");

    if (isEnoent && host.includes("tiktok.com")) {
      try {
        const fallback = await fetchTikTokViaPublicApi(parsed.toString(), outPath);
        if (fallback) {
          return NextResponse.json({
            id,
            videoUrl: `/api/studio/fetch-video?id=${id}`,
            uploaderHandle: fallback.uploaderHandle,
            title: fallback.title,
          });
        }
      } catch (fallbackErr) {
        console.error("[studio/fetch-video] TikTok fallback failed:", fallbackErr);
      }
    }

    if (isEnoent) {
      return NextResponse.json(
        {
          error:
            "Server ini belum punya yt-dlp untuk download link YouTube. Gunakan tombol upload .mp4/.mov manual di bawah, atau jalankan Studio di localhost Mac.",
        },
        { status: 500 }
      );
    }

    const errorLine =
      stderrText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .reverse()
        .find((l) => l.startsWith("ERROR:")) ||
      stderrText.trim().split(/\r?\n/).pop() ||
      message;
    console.error("[studio/fetch-video] yt-dlp error:", message, stderrText);
    return NextResponse.json(
      {
        error: `Gagal mengambil video: ${errorLine.slice(0, 220)}`,
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const id = request.nextUrl.searchParams.get("id")?.trim() || "";
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Invalid video id" }, { status: 400 });
  }

  const filePath = path.join(VIDEO_DIR, `${id}.mp4`);
  const fileStat = await stat(filePath).catch(() => null);
  if (!fileStat) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  const totalSize = fileStat.size;
  const range = request.headers.get("range");
  const buffer = await readFile(filePath);

  if (range) {
    const match = range.match(/bytes=(\d+)-(\d*)/);
    if (match) {
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
      const chunk = buffer.subarray(start, end + 1);
      return new NextResponse(chunk, {
        status: 206,
        headers: {
          "Content-Type": "video/mp4",
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunk.length),
          "Cache-Control": "private, max-age=3600",
        },
      });
    }
  }

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
      "Content-Length": String(totalSize),
      "Cache-Control": "private, max-age=3600",
    },
  });
}
