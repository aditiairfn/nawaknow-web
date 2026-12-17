import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const VIDEO_TMP_DIR = "/tmp/nawa-studio-videos";
const EXPORT_TMP_DIR = "/tmp/nawa-studio-exports";

function resolveFfmpegBinary(): string {
  const candidates = [
    "/opt/homebrew/bin/ffmpeg",
    "/usr/local/bin/ffmpeg",
    "/usr/bin/ffmpeg",
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return "ffmpeg";
}

function getBinaryEnv() {
  const currentPath = process.env.PATH || "";
  const nodeBin = path.dirname(process.execPath);
  const extraPaths = ["/opt/homebrew/bin", "/usr/local/bin", nodeBin];
  const merged = Array.from(
    new Set([...extraPaths, ...currentPath.split(":")])
  )
    .filter(Boolean)
    .join(":");
  return { ...process.env, PATH: merged };
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  const jobId = randomUUID();
  const jobDir = path.join(EXPORT_TMP_DIR, jobId);

  try {
    const formData = await request.formData();
    const videoId = String(formData.get("videoId") || "").trim();
    const videoFile = formData.get("video");
    const hookPng = formData.get("hookPng");
    const watermarkPng = formData.get("watermarkPng");
    const hookSecondsRaw = Number(formData.get("hookSeconds") || 3);
    const hookSeconds =
      Number.isFinite(hookSecondsRaw) && hookSecondsRaw > 0
        ? hookSecondsRaw
        : 3;

    if (!(hookPng instanceof File)) {
      return NextResponse.json(
        { error: "Overlay hook PNG wajib disertakan." },
        { status: 400 }
      );
    }

    await mkdir(jobDir, { recursive: true });

    let inputVideoPath = "";
    if (videoId && /^[a-z0-9-]+$/i.test(videoId)) {
      const candidate = path.join(VIDEO_TMP_DIR, `${videoId}.mp4`);
      if (existsSync(candidate)) {
        inputVideoPath = candidate;
      }
    }

    if (!inputVideoPath) {
      if (!(videoFile instanceof File)) {
        return NextResponse.json(
          { error: "File video sumber tidak ditemukan." },
          { status: 400 }
        );
      }
      inputVideoPath = path.join(jobDir, "input.mp4");
      await writeFile(inputVideoPath, Buffer.from(await videoFile.arrayBuffer()));
    }

    const hookPngPath = path.join(jobDir, "hook.png");
    await writeFile(hookPngPath, Buffer.from(await hookPng.arrayBuffer()));

    const hasWatermark = watermarkPng instanceof File && watermarkPng.size > 0;
    const watermarkPngPath = path.join(jobDir, "watermark.png");
    if (hasWatermark) {
      await writeFile(
        watermarkPngPath,
        Buffer.from(await watermarkPng.arrayBuffer())
      );
    }

    const outputPath = path.join(jobDir, "output.mp4");
    const ffmpegBin = resolveFfmpegBinary();

    const args: string[] = [
      "-y",
      "-i",
      inputVideoPath,
      "-i",
      hookPngPath,
    ];
    if (hasWatermark) {
      args.push("-i", watermarkPngPath);
    }

    const hookEnable =
      hookSeconds >= 900 ? "" : `:enable='between(t,0,${hookSeconds})'`;

    const filterComplex = hasWatermark
      ? `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1[bg];[bg][1:v]overlay=0:0${hookEnable}[v1];[v1][2:v]overlay=0:0[outv]`
      : `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1[bg];[bg][1:v]overlay=0:0${hookEnable}[outv]`;

    args.push(
      "-filter_complex",
      filterComplex,
      "-map",
      "[outv]",
      "-map",
      "0:a?",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-maxrate",
      "4500k",
      "-bufsize",
      "9000k",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      outputPath
    );

    await execFileAsync(ffmpegBin, args, {
      env: getBinaryEnv(),
      timeout: 120000,
      maxBuffer: 8 * 1024 * 1024,
    });

    const outBuffer = await readFile(outputPath);

    return new NextResponse(outBuffer, {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": 'attachment; filename="nawaknow-reels-hook.mp4"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal render video dengan ffmpeg.";
    console.error("[studio/export-video] error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    await rm(jobDir, { recursive: true, force: true }).catch(() => {});
  }
}
