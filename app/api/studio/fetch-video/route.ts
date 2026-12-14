import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, readFile, stat } from "node:fs/promises";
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

function formatUploaderHandle(
  uploaderId: string,
  uploader: string,
  channel: string
): string {
  const raw =
    (uploaderId && uploaderId !== "NA" ? uploaderId : "") ||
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
  const isSupportedHost =
    host.includes("youtube.com") ||
    host.includes("youtu.be") ||
    host.includes("tiktok.com");

  if (!isSupportedHost) {
    return NextResponse.json(
      { error: "Saat ini mendukung link YouTube / YouTube Shorts dan TikTok." },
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
      "%(uploader_id)s\t%(uploader)s\t%(channel)s\t%(title)s",
      "--no-simulate",
      "-f",
      "bv*[height<=1920][ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b",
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
        .filter(Boolean)
        .pop() || "";

    const [uploaderId = "", uploader = "", channel = "", title = ""] =
      lastLine.split("\t");

    const uploaderHandle = formatUploaderHandle(uploaderId, uploader, channel);

    const fileInfo = await stat(outPath).catch(() => null);
    if (!fileInfo || fileInfo.size === 0) {
      return NextResponse.json(
        { error: "Video gagal disimpan oleh yt-dlp." },
        { status: 500 }
      );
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
