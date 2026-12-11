import type { PalettePreset, StudioDraft } from "./presets";

export const IG_WIDTH = 1080;
export const IG_HEIGHT = 1350;
export const REELS_WIDTH = 1080;
export const REELS_HEIGHT = 1920;

const TEMPLATE_CACHE = new Map<string, HTMLImageElement>();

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

  if (resolved.startsWith("/templates/") && TEMPLATE_CACHE.has(resolved)) {
    return TEMPLATE_CACHE.get(resolved) ?? null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (resolved.startsWith("/templates/")) {
        TEMPLATE_CACHE.set(resolved, img);
      }
      resolve(img);
    };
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
 * Tints an alpha-masked region from a template image into a solid color.
 */
function drawTintedRegion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  tintColor: string
) {
  const off = document.createElement("canvas");
  off.width = sw;
  off.height = sh;
  const octx = off.getContext("2d");
  if (!octx) return;

  octx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  octx.globalCompositeOperation = "source-in";
  octx.fillStyle = tintColor;
  octx.fillRect(0, 0, sw, sh);

  ctx.drawImage(off, 0, 0, sw, sh, dx, dy, dw, dh);
}

/**
 * Extracts the bottom NAWRELEASE! footer bar from weekly.png, removes its
 * burgundy background, and recolors the white blurb + NAWRELEASE! logo
 * to the chosen contrast text color.
 */
function drawRecoloredWeeklyFooter(
  ctx: CanvasRenderingContext2D,
  weeklyImg: HTMLImageElement,
  footerY: number,
  footerH: number,
  textColor: string
) {
  const off = document.createElement("canvas");
  off.width = IG_WIDTH;
  off.height = footerH;
  const octx = off.getContext("2d");
  if (!octx) return;

  octx.drawImage(
    weeklyImg,
    0,
    footerY,
    IG_WIDTH,
    footerH,
    0,
    0,
    IG_WIDTH,
    footerH
  );

  const imgData = octx.getImageData(0, 0, IG_WIDTH, footerH);
  const data = imgData.data;

  // Parse target RGB
  const tmp = document.createElement("canvas");
  tmp.width = 1;
  tmp.height = 1;
  const tctx = tmp.getContext("2d");
  let tr = 247;
  let tg = 255;
  let tb = 247;
  if (tctx) {
    tctx.fillStyle = textColor;
    tctx.fillRect(0, 0, 1, 1);
    const p = tctx.getImageData(0, 0, 1, 1).data;
    tr = p[0];
    tg = p[1];
    tb = p[2];
  }

  // Background in weekly.png footer is #74121D (rgb ~116, 18, 29); text/logo is white (#FFFFFF)
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a === 0) continue;

    // Measure whiteness/luminance relative to burgundy background
    const minChannel = Math.min(r, g, b);
    const alphaWeight = Math.max(0, Math.min(1, (minChannel - 30) / 170));
    data[i] = tr;
    data[i + 1] = tg;
    data[i + 2] = tb;
    data[i + 3] = Math.round(a * alphaWeight);
  }

  octx.putImageData(imgData, 0, 0);
  ctx.drawImage(off, 0, footerY);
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
 * Composites user's actual /templates/on-top-1.png directly on top.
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

  ctx.fillStyle = "#161813";
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  const [img, onTopTemplate] = await Promise.all([
    loadCanvasImage(draft.imageUrl),
    loadCanvasImage("/templates/on-top-1.png"),
  ]);

  if (img) {
    drawCoverImage(ctx, img, 0, 0, IG_WIDTH, IG_HEIGHT, 0.35);
  }

  // Lower-third solid band (matching dwp 26 1-2.jpg)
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

  // Composite user's exact on-top-1.png template
  if (onTopTemplate) {
    ctx.drawImage(onTopTemplate, 0, 0, IG_WIDTH, IG_HEIGHT);
  }
}

/**
 * 2. Carousel Slide 2 (Detail Summary) — 1080 x 1350
 * Uses the authentic top logo bar cropped from /templates/weekly.png
 * (nawaKNOW left + infinity mark right, matching dwp 26 2.jpg).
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
  const headerH = 128;
  ctx.fillStyle = palette.slide2HeaderBg;
  ctx.fillRect(0, 0, IG_WIDTH, headerH);

  const [img, weeklyTemplate] = await Promise.all([
    loadCanvasImage(draft.secondaryImageUrl || draft.imageUrl),
    loadCanvasImage("/templates/weekly.png"),
  ]);

  if (weeklyTemplate) {
    // Crop top 128px from weekly.png (authentic nawaKNOW + infinity mark)
    if (palette.slide2HeaderText.toUpperCase() === "#F7FFF7") {
      ctx.drawImage(weeklyTemplate, 0, 0, IG_WIDTH, headerH, 0, 0, IG_WIDTH, headerH);
    } else {
      drawTintedRegion(
        ctx,
        weeklyTemplate,
        0,
        0,
        IG_WIDTH,
        headerH,
        0,
        0,
        IG_WIDTH,
        headerH,
        palette.slide2HeaderText
      );
    }
  }

  // Centered Landscape Inset Photo
  const photoX = 86;
  const photoY = 160;
  const photoW = IG_WIDTH - photoX * 2;
  const photoH = 540;

  ctx.fillStyle = "#1E201B";
  ctx.fillRect(photoX, photoY, photoW, photoH);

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

  ctx.font = `700 32px "Switzer", system-ui, sans-serif`;
  const subLines = wrapTextLines(ctx, draft.detailSubheading, maxContentW, 2);
  subLines.forEach((line) => {
    ctx.fillText(line, contentX, cursorY);
    cursorY += 42;
  });

  cursorY += 26;

  if (draft.bulletHeading.trim()) {
    ctx.font = `600 30px "Switzer", system-ui, sans-serif`;
    ctx.fillText(draft.bulletHeading.trim(), contentX, cursorY);
    cursorY += 42;
  }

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
 * Composites user's actual /templates/weekly.png directly!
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

  const [img, weeklyTemplate] = await Promise.all([
    loadCanvasImage(draft.imageUrl),
    loadCanvasImage("/templates/weekly.png"),
  ]);

  if (img) {
    drawCoverImage(ctx, img, 0, 0, IG_WIDTH, IG_HEIGHT, 0.3);
  }

  // Dark gradient behind lead copy
  const footerH = 186;
  const footerY = IG_HEIGHT - footerH;
  const bottomGrad = ctx.createLinearGradient(0, footerY - 460, 0, footerY);
  bottomGrad.addColorStop(0, "rgba(12, 15, 10, 0)");
  bottomGrad.addColorStop(0.55, "rgba(12, 15, 10, 0.68)");
  bottomGrad.addColorStop(1, "rgba(12, 15, 10, 0.92)");
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, footerY - 460, IG_WIDTH, 460);

  // Lead text above footer bar
  ctx.fillStyle = "#F7FFF7";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `600 40px "Switzer", system-ui, sans-serif`;
  const leadLines = wrapTextLines(ctx, draft.releaseLead, IG_WIDTH - 148, 5);
  const leadLineH = 52;
  const leadStartY = footerY - 48 - leadLines.length * leadLineH;
  leadLines.forEach((line, idx) => {
    ctx.fillText(line, 74, leadStartY + idx * leadLineH);
  });

  if (weeklyTemplate) {
    if (palette.primaryBg.toUpperCase() === "#74121D") {
      // Exact 1:1 original weekly.png overlay!
      ctx.drawImage(weeklyTemplate, 0, 0, IG_WIDTH, IG_HEIGHT);
    } else {
      // Top logo bar straight from weekly.png
      ctx.drawImage(weeklyTemplate, 0, 0, IG_WIDTH, footerY, 0, 0, IG_WIDTH, footerY);
      // Recolored footer bar + authentic NAWRELEASE! logo & blurb
      ctx.fillStyle = palette.primaryBg;
      ctx.fillRect(0, footerY, IG_WIDTH, footerH);
      drawRecoloredWeeklyFooter(ctx, weeklyTemplate, footerY, footerH, palette.primaryText);
    }
  }
}

/**
 * 4. Reels / YouTube 3-Sec Hook Overlay — 1080 x 1920
 * Uses the authentic infinity + nawaKNOW tag cropped from /templates/contoh-reels.png.
 */
export function drawReelsHookOverlay(
  ctx: CanvasRenderingContext2D,
  draft: StudioDraft,
  palette: PalettePreset,
  reelsTemplate?: HTMLImageElement | null
) {
  const hookText = (
    draft.reelsHook.trim() ||
    draft.coverHeadline.trim() ||
    "BREAKING MUSIC NEWS"
  ).toUpperCase();

  // Coordinates aligned with contoh-reels.png (1080x1920)
  const boxX = 140;
  const boxW = 804;
  const padX = 28;
  const padY = 26;

  ctx.save();
  ctx.font = `800 38px "Switzer", system-ui, sans-serif`;
  const lines = wrapTextLines(ctx, hookText, boxW - padX * 2, 3);
  const lineH = 48;
  const boxH = Math.max(120, lines.length * lineH + padY * 2);
  const boxY = 1254;

  // Hard black shadow behind box (matching contoh-reels.png)
  ctx.fillStyle = "#0C0F0A";
  ctx.beginPath();
  ctx.roundRect(boxX - 14, boxY + 16, boxW, boxH, [14, 0, 14, 18]);
  ctx.fill();

  // Main headline box
  ctx.fillStyle = palette.reelsBoxBg;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Authentic infinity + nawaKNOW tag cropped directly from contoh-reels.png
  if (reelsTemplate) {
    const srcTagX = 620;
    const srcTagY = 1178;
    const srcTagW = 330;
    const srcTagH = 76;
    ctx.drawImage(
      reelsTemplate,
      srcTagX,
      srcTagY,
      srcTagW,
      srcTagH,
      boxX + boxW - srcTagW,
      boxY - srcTagH,
      srcTagW,
      srcTagH
    );
  }

  // Dynamic headline text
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

  const [img, reelsTemplate] = await Promise.all([
    options.transparent ? Promise.resolve(null) : loadCanvasImage(draft.imageUrl),
    loadCanvasImage("/templates/contoh-reels.png"),
  ]);

  if (!options.transparent) {
    ctx.fillStyle = "#141612";
    ctx.fillRect(0, 0, REELS_WIDTH, REELS_HEIGHT);

    if (img) {
      drawCoverImage(ctx, img, 0, 0, REELS_WIDTH, REELS_HEIGHT, 0.35);
      ctx.fillStyle = "rgba(12, 15, 10, 0.25)";
      ctx.fillRect(0, 0, REELS_WIDTH, REELS_HEIGHT);
    }
  }

  drawReelsHookOverlay(ctx, draft, palette, reelsTemplate);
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

  const reelsTemplate = await loadCanvasImage("/templates/contoh-reels.png");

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
        drawReelsHookOverlay(ctx, draft, palette, reelsTemplate);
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
