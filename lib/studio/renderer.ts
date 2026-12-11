import type { PalettePreset, StudioDraft } from "./presets";

export const IG_WIDTH = 1080;
export const IG_HEIGHT = 1350;
export const REELS_WIDTH = 1080;
export const REELS_HEIGHT = 1920;

function resolveProxiedImageUrl(src: string): string {
  if (!src) return "";
  if (src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/")) {
    return src;
  }
  return `/api/studio/image-proxy?url=${encodeURIComponent(src)}`;
}

export async function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  const resolved = resolveProxiedImageUrl(src);
  if (!resolved) return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolved;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focalY = 0.38
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) * focalY;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Vector Nawaknow Infinity Mark (interlocking double-link loop)
 */
function drawInfinityMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  color: string,
  withShadow = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  const scale = width / 64;
  ctx.scale(scale, scale);

  if (withShadow) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 2;
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Left loop
  ctx.beginPath();
  ctx.arc(-13, 0, 13, 0, Math.PI * 2);
  ctx.stroke();

  // Right loop
  ctx.beginPath();
  ctx.arc(13, 0, 13, 0, Math.PI * 2);
  ctx.stroke();

  // Inner bridge highlight
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.lineTo(4, 9);
  ctx.stroke();

  ctx.restore();
}

/**
 * Vector "nawaKNOW" wordmark (lowercase "nawa" + bold uppercase "KNOW")
 */
function drawNawaWordmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fontSize: number,
  color: string,
  align: "left" | "right" = "left",
  withShadow = false
) {
  ctx.save();
  if (withShadow) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 2;
  }

  ctx.fillStyle = color;
  ctx.textBaseline = "middle";

  const nawaFont = `700 ${fontSize}px "Switzer", system-ui, sans-serif`;
  const knowFont = `800 ${Math.round(fontSize * 1.02)}px "Switzer", system-ui, sans-serif`;

  ctx.font = nawaFont;
  const nawaWidth = ctx.measureText("nawa").width;
  ctx.font = knowFont;
  const knowWidth = ctx.measureText("KNOW").width;
  const totalWidth = nawaWidth + knowWidth;

  const startX = align === "right" ? x - totalWidth : x;

  ctx.textAlign = "left";
  ctx.font = nawaFont;
  ctx.fillText("nawa", startX, y);

  ctx.font = knowFont;
  ctx.fillText("KNOW", startX + nawaWidth - 1, y);

  ctx.restore();
}

function drawNawreleaseBadge(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  centerY: number,
  fontSize: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const nawaFont = `700 ${fontSize}px "Switzer", system-ui, sans-serif`;
  const releaseFont = `800 ${fontSize}px "Switzer", system-ui, sans-serif`;

  ctx.font = nawaFont;
  const w1 = ctx.measureText("naw").width;
  ctx.font = releaseFont;
  const w2 = ctx.measureText("RELEASE!").width;

  const startX = rightX - (w1 + w2);
  ctx.font = nawaFont;
  ctx.fillText("naw", startX, centerY);
  ctx.font = releaseFont;
  ctx.fillText("RELEASE!", startX + w1 - 1, centerY);
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines?: number
): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (maxLines && lines.length >= maxLines) {
        break;
      }
    }
  }

  if (!maxLines || lines.length < maxLines) {
    lines.push(current);
  } else if (lines.length === maxLines) {
    // Append ellipsis if truncated
    const lastIdx = lines.length - 1;
    let last = lines[lastIdx];
    while (last.length > 3 && ctx.measureText(`${last}...`).width > maxWidth) {
      last = last.slice(0, -1).trim();
    }
    if (words.length > 1) {
      lines[lastIdx] = `${last}...`;
    }
  }

  return lines;
}

/**
 * 1. Carousel Slide 1 (Cover) — 1080 x 1350
 * Matches on top 1.png + dwp 26 1-2.jpg
 */
export async function renderCarouselSlide1(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  // Background fallback
  ctx.fillStyle = "#161813";
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  const img = await loadCanvasImage(draft.imageUrl);
  if (img) {
    drawCoverImage(ctx, img, 0, 0, IG_WIDTH, IG_HEIGHT, 0.35);
  }

  // Top subtle gradient for logo legibility
  const topGrad = ctx.createLinearGradient(0, 0, 0, 180);
  topGrad.addColorStop(0, "rgba(12, 15, 10, 0.55)");
  topGrad.addColorStop(1, "rgba(12, 15, 10, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, IG_WIDTH, 180);

  // Top-left Infinity + Top-right nawaKNOW (on top 1.png)
  drawInfinityMark(ctx, 102, 74, 56, "#F7FFF7", true);
  drawNawaWordmark(ctx, IG_WIDTH - 68, 74, 34, "#F7FFF7", "right", true);

  // Lower-third solid band (leaving ~130px of photo visible underneath like dwp 26 1-2.jpg)
  const headline = draft.coverHeadline.trim() || "Judul Berita / Gigs Nawaknow";
  ctx.font = `700 62px "Switzer", system-ui, sans-serif`;
  const lines = wrapTextLines(ctx, headline, IG_WIDTH - 144, 4);
  const lineHeight = 76;
  const paddingY = 58;
  const bandHeight = Math.max(250, lines.length * lineHeight + paddingY * 2);
  const bottomPeek = 128;
  const bandY = IG_HEIGHT - bottomPeek - bandHeight;

  ctx.fillStyle = palette.primaryBg;
  ctx.fillRect(0, bandY, IG_WIDTH, bandHeight);

  ctx.fillStyle = palette.primaryText;
  ctx.font = `700 62px "Switzer", system-ui, sans-serif`;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  const textStartY = bandY + (bandHeight - lines.length * lineHeight) / 2 + 4;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 72, textStartY + idx * lineHeight);
  });
}

/**
 * 2. Carousel Slide 2 (Detail Summary) — 1080 x 1350
 * Matches dwp 26 2.jpg
 */
export async function renderCarouselSlide2(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  // Body background
  ctx.fillStyle = palette.slide2BodyBg;
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  // Top Header Bar
  const headerH = 122;
  ctx.fillStyle = palette.slide2HeaderBg;
  ctx.fillRect(0, 0, IG_WIDTH, headerH);

  drawNawaWordmark(ctx, 78, headerH / 2 + 2, 34, palette.slide2HeaderText, "left");
  drawInfinityMark(ctx, IG_WIDTH - 104, headerH / 2 + 2, 56, palette.slide2HeaderText);

  // Centered Landscape Inset Photo
  const photoX = 86;
  const photoY = 160;
  const photoW = IG_WIDTH - photoX * 2;
  const photoH = 540;

  ctx.fillStyle = "#1E201B";
  ctx.fillRect(photoX, photoY, photoW, photoH);

  const img = await loadCanvasImage(draft.secondaryImageUrl || draft.imageUrl);
  if (img) {
    drawCoverImage(ctx, img, photoX, photoY, photoW, photoH, 0.42);
  }

  // Text content below photo
  const contentX = 86;
  const maxContentW = IG_WIDTH - contentX * 2;
  let cursorY = photoY + photoH + 56;

  ctx.fillStyle = palette.slide2BodyText;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  // Subheading
  ctx.font = `700 32px "Switzer", system-ui, sans-serif`;
  const subLines = wrapTextLines(ctx, draft.detailSubheading, maxContentW, 2);
  subLines.forEach((line) => {
    ctx.fillText(line, contentX, cursorY);
    cursorY += 42;
  });

  cursorY += 26;

  // Bullet Heading (e.g. ✨ Poin Penting:)
  if (draft.bulletHeading.trim()) {
    ctx.font = `600 30px "Switzer", system-ui, sans-serif`;
    ctx.fillText(draft.bulletHeading.trim(), contentX, cursorY);
    cursorY += 42;
  }

  // Bullet Items
  const bullets = draft.bulletsText
    .split("\n")
    .map((b) => b.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 4);

  ctx.font = `500 28px "Switzer", system-ui, sans-serif`;
  for (const b of bullets) {
    const wrapped = wrapTextLines(ctx, `• ${b}`, maxContentW, 2);
    for (const line of wrapped) {
      if (cursorY > IG_HEIGHT - 190) break;
      ctx.fillText(line, contentX, cursorY);
      cursorY += 37;
    }
  }

  cursorY += 26;

  // Bottom Section (e.g. 🎧 Konteks & Detail:)
  if (draft.bottomHeading.trim() && cursorY < IG_HEIGHT - 120) {
    ctx.font = `600 30px "Switzer", system-ui, sans-serif`;
    ctx.fillText(draft.bottomHeading.trim(), contentX, cursorY);
    cursorY += 42;
  }

  if (draft.bottomText.trim() && cursorY < IG_HEIGHT - 70) {
    ctx.font = `500 27px "Switzer", system-ui, sans-serif`;
    const bottomLines = wrapTextLines(ctx, draft.bottomText, maxContentW, 4);
    for (const line of bottomLines) {
      if (cursorY > IG_HEIGHT - 48) break;
      ctx.fillText(line, contentX, cursorY);
      cursorY += 36;
    }
  }
}

/**
 * 3. Release Template (NAWRELEASE!) — 1080 x 1350
 * Matches weekly.png & weekly contoh.png
 */
export async function renderReleaseSlide(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  ctx.fillStyle = "#161813";
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  const img = await loadCanvasImage(draft.imageUrl);
  if (img) {
    drawCoverImage(ctx, img, 0, 0, IG_WIDTH, IG_HEIGHT, 0.3);
  }

  // Top vignette
  const topGrad = ctx.createLinearGradient(0, 0, 0, 170);
  topGrad.addColorStop(0, "rgba(12, 15, 10, 0.5)");
  topGrad.addColorStop(1, "rgba(12, 15, 10, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, IG_WIDTH, 170);

  // Bottom dark vignette for white lead text
  const footerH = 186;
  const bottomGrad = ctx.createLinearGradient(0, IG_HEIGHT - footerH - 460, 0, IG_HEIGHT - footerH);
  bottomGrad.addColorStop(0, "rgba(12, 15, 10, 0)");
  bottomGrad.addColorStop(0.55, "rgba(12, 15, 10, 0.68)");
  bottomGrad.addColorStop(1, "rgba(12, 15, 10, 0.92)");
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, IG_HEIGHT - footerH - 460, IG_WIDTH, 460);

  // Top-left nawaKNOW + Top-right Infinity (matches weekly.png)
  drawNawaWordmark(ctx, 74, 74, 34, "#F7FFF7", "left", true);
  drawInfinityMark(ctx, IG_WIDTH - 104, 74, 56, "#F7FFF7", true);

  // Lead text above footer bar
  ctx.fillStyle = "#F7FFF7";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `600 40px "Switzer", system-ui, sans-serif`;
  const leadLines = wrapTextLines(ctx, draft.releaseLead, IG_WIDTH - 148, 5);
  const leadLineH = 52;
  const leadStartY = IG_HEIGHT - footerH - 48 - leadLines.length * leadLineH;
  leadLines.forEach((line, idx) => {
    ctx.fillText(line, 74, leadStartY + idx * leadLineH);
  });

  // Bottom Footer Bar (default Burgundy #74121D, switchable by palette)
  const footerY = IG_HEIGHT - footerH;
  ctx.fillStyle = palette.primaryBg;
  ctx.fillRect(0, footerY, IG_WIDTH, footerH);

  // Left blurb
  ctx.fillStyle = palette.primaryText;
  ctx.font = `400 18px "Switzer", system-ui, sans-serif`;
  const blurbLines = wrapTextLines(ctx, draft.releaseBlurb, 540, 4);
  const blurbStartY = footerY + (footerH - blurbLines.length * 24) / 2;
  blurbLines.forEach((line, idx) => {
    ctx.fillText(line, 74, blurbStartY + idx * 24);
  });

  // Right NAWRELEASE! mark
  drawNawreleaseBadge(ctx, IG_WIDTH - 74, footerY + footerH / 2, 34, palette.primaryText);
}

/**
 * 4. Reels / YouTube 3-Sec Hook Overlay — 1080 x 1920
 * Matches contoh reels.png
 */
export function drawReelsHookOverlay(
  ctx: CanvasRenderingContext2D,
  draft: StudioDraft,
  palette: PalettePreset
) {
  const hookText = (draft.reelsHook.trim() || draft.coverHeadline.trim() || "BREAKING MUSIC NEWS").toUpperCase();
  const boxX = 140;
  const boxW = 804;
  const padX = 28;
  const padY = 26;

  ctx.save();
  ctx.font = `800 38px "Switzer", system-ui, sans-serif`;
  const lines = wrapTextLines(ctx, hookText, boxW - padX * 2, 3);
  const lineH = 48;
  const boxH = Math.max(120, lines.length * lineH + padY * 2);
  const boxY = 1235;

  // Solid hard shadow behind main box (bottom-left rounded like contoh reels.png)
  const shadowOffsetX = -14;
  const shadowOffsetY = 16;
  ctx.fillStyle = "#0C0F0A";
  ctx.beginPath();
  ctx.roundRect(
    boxX + shadowOffsetX,
    boxY + shadowOffsetY,
    boxW,
    boxH,
    [14, 0, 14, 18]
  );
  ctx.fill();

  // Main headline box
  ctx.fillStyle = palette.reelsBoxBg;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Small top-right brand tag
  const tagW = 324;
  const tagH = 58;
  const tagX = boxX + boxW - tagW;
  const tagY = boxY - tagH;

  // Thin accent line above tag
  ctx.fillStyle = palette.reelsBoxBg;
  ctx.fillRect(tagX, tagY - 6, tagW, 6);

  ctx.fillStyle = palette.reelsTagBg;
  ctx.fillRect(tagX, tagY, tagW, tagH);

  drawInfinityMark(ctx, tagX + 46, tagY + tagH / 2, 38, palette.reelsTagText);
  drawNawaWordmark(ctx, tagX + 86, tagY + tagH / 2 + 1, 24, palette.reelsTagText, "left");

  // Headline text inside main box
  ctx.fillStyle = palette.reelsBoxText;
  ctx.font = `800 38px "Switzer", system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const textStartY = boxY + (boxH - lines.length * lineH) / 2 + 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, boxX + padX, textStartY + idx * lineH);
  });

  ctx.restore();
}

export async function renderReelsCanvas(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset,
  options: { transparent?: boolean } = {}
) {
  canvas.width = REELS_WIDTH;
  canvas.height = REELS_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  ctx.clearRect(0, 0, REELS_WIDTH, REELS_HEIGHT);

  if (!options.transparent) {
    ctx.fillStyle = "#141612";
    ctx.fillRect(0, 0, REELS_WIDTH, REELS_HEIGHT);

    const img = await loadCanvasImage(draft.imageUrl);
    if (img) {
      drawCoverImage(ctx, img, 0, 0, REELS_WIDTH, REELS_HEIGHT, 0.35);
      ctx.fillStyle = "rgba(12, 15, 10, 0.25)";
      ctx.fillRect(0, 0, REELS_WIDTH, REELS_HEIGHT);
    }
  }

  drawReelsHookOverlay(ctx, draft, palette);
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
}

/**
 * Renders an uploaded video clip (9:16 1080x1920) with the 3-second Nawaknow hook overlay
 * burned onto the first `hookSeconds` seconds using Canvas + MediaRecorder.
 */
export async function exportVideoWithHook(
  videoUrl: string,
  draft: StudioDraft,
  palette: PalettePreset,
  hookSeconds = 3,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; ext: string }> {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  const video = document.createElement("video");
  video.src = videoUrl;
  video.crossOrigin = "anonymous";
  video.playsInline = true;
  video.muted = false;

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Gagal memuat file video."));
  });

  const canvas = document.createElement("canvas");
  canvas.width = REELS_WIDTH;
  canvas.height = REELS_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  const mimeType = MediaRecorder.isTypeSupported("video/mp4;codecs=avc1")
    ? "video/mp4;codecs=avc1"
    : MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";

  const ext = mimeType.includes("mp4") ? "mp4" : "webm";

  const canvasStream = canvas.captureStream(30);
  // Attempt to capture audio track if available
  const videoWithCapture = video as HTMLVideoElement & {
    captureStream?: () => MediaStream;
    mozCaptureStream?: () => MediaStream;
  };
  const mediaStream =
    videoWithCapture.captureStream?.() || videoWithCapture.mozCaptureStream?.();
  if (mediaStream) {
    mediaStream.getAudioTracks().forEach((track) => {
      canvasStream.addTrack(track);
    });
  }

  const recorder = new MediaRecorder(canvasStream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  recorder.start(200);
  video.currentTime = 0;
  await video.play();

  const duration = Math.max(video.duration || 3, 0.5);

  await new Promise<void>((resolve) => {
    const drawFrame = () => {
      if (video.paused || video.ended) {
        onProgress?.(100);
        resolve();
        return;
      }

      // Draw video cropped to 9:16 cover
      const vw = video.videoWidth || 1080;
      const vh = video.videoHeight || 1920;
      const vRatio = vw / vh;
      const tRatio = REELS_WIDTH / REELS_HEIGHT;
      let sx = 0;
      let sy = 0;
      let sw = vw;
      let sh = vh;

      if (vRatio > tRatio) {
        sw = vh * tRatio;
        sx = (vw - sw) / 2;
      } else {
        sh = vw / tRatio;
        sy = (vh - sh) * 0.4;
      }

      ctx.fillStyle = "#0C0F0A";
      ctx.fillRect(0, 0, REELS_WIDTH, REELS_HEIGHT);
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, REELS_WIDTH, REELS_HEIGHT);

      if (video.currentTime <= hookSeconds) {
        drawReelsHookOverlay(ctx, draft, palette);
      }

      onProgress?.(Math.min(99, Math.round((video.currentTime / duration) * 100)));
      requestAnimationFrame(drawFrame);
    };

    requestAnimationFrame(drawFrame);
  });

  recorder.stop();
  const blob = await done;
  return { blob, ext };
}
