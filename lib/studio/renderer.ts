import type { PalettePreset, StudioDraft } from "./presets";

export const IG_WIDTH = 1080;
export const IG_HEIGHT = 1350;
export const REELS_WIDTH = 1080;
export const REELS_HEIGHT = 1920;

const TEMPLATE_CACHE = new Map<string, HTMLImageElement>();
let fontsLoadedPromise: Promise<void> | null = null;

async function ensureStudioFonts(): Promise<void> {
  if (typeof document === "undefined") return;
  if (!fontsLoadedPromise) {
    fontsLoadedPromise = (async () => {
      const specs: { family: string; url: string; weight: string; style: string }[] = [
        { family: "NawaApfel", url: "/fonts/ApfelGrotezk-Regular.woff2", weight: "400", style: "normal" },
        { family: "NawaApfel", url: "/fonts/ApfelGrotezk-Mittel.woff2", weight: "500", style: "normal" },
        { family: "NawaApfel", url: "/fonts/ApfelGrotezk-Fett.woff2", weight: "700", style: "normal" },
        { family: "NawaApfel", url: "/fonts/ApfelGrotezk-Satt.woff2", weight: "800", style: "normal" },
        { family: "NawaSwitzer", url: "/fonts/Switzer-Regular.woff2", weight: "400", style: "normal" },
        { family: "NawaSwitzer", url: "/fonts/Switzer-Italic.woff2", weight: "400", style: "italic" },
        { family: "NawaSwitzer", url: "/fonts/Switzer-Medium.woff2", weight: "500", style: "normal" },
        { family: "NawaSwitzer", url: "/fonts/Switzer-Semibold.woff2", weight: "600", style: "normal" },
        { family: "NawaSwitzer", url: "/fonts/Switzer-Bold.woff2", weight: "700", style: "normal" },
        { family: "NawaSwitzer", url: "/fonts/Switzer-BoldItalic.woff2", weight: "700", style: "italic" },
      ];
      await Promise.all(
        specs.map(async (spec) => {
          try {
            const face = new FontFace(spec.family, `url(${spec.url})`, {
              weight: spec.weight,
              style: spec.style,
            });
            const loaded = await face.load();
            document.fonts.add(loaded);
          } catch {
            // Ignore if already registered or unreachable
          }
        })
      );
      await document.fonts.ready;
    })();
  }
  await fontsLoadedPromise;
}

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
  focalX = 0.5,
  focalY = 0.35,
  zoom = 1
) {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (!nw || !nh) return;

  const imgRatio = nw / nh;
  const targetRatio = dw / dh;

  let baseSw = nw;
  let baseSh = nh;

  if (imgRatio > targetRatio) {
    baseSw = nh * targetRatio;
    baseSh = nh;
  } else {
    baseSw = nw;
    baseSh = nw / targetRatio;
  }

  const safeZoom = Math.max(1, Math.min(2.5, zoom));
  const sw = baseSw / safeZoom;
  const sh = baseSh / safeZoom;

  const maxSx = Math.max(0, nw - sw);
  const maxSy = Math.max(0, nh - sh);
  const sx = Math.max(0, Math.min(maxSx, maxSx * focalX));
  const sy = Math.max(0, Math.min(maxSy, maxSy * focalY));

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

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

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a === 0) continue;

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

interface RichWord {
  text: string;
  bold: boolean;
  italic: boolean;
}

function tokenizeRichWords(input: string): RichWord[] {
  const tokens: RichWord[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const segments = input.replace(/\s+/g, " ").trim().split(pattern);

  for (const seg of segments) {
    if (!seg) continue;
    let bold = false;
    let italic = false;
    let clean = seg;

    if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
      bold = true;
      clean = seg.slice(2, -2);
    } else if (seg.startsWith("*") && seg.endsWith("*") && seg.length > 2) {
      bold = true;
      italic = true;
      clean = seg.slice(1, -1);
    }

    const words = clean.split(" ").filter(Boolean);
    for (const w of words) {
      tokens.push({ text: w, bold, italic });
    }
  }

  return tokens;
}

function getSwitzerFont(word: RichWord, fontSize: number): string {
  const style = word.italic ? "italic" : "normal";
  const weight = word.bold ? "700" : "400";
  return `${style} ${weight} ${fontSize}px "NawaSwitzer", system-ui, sans-serif`;
}

function measureAndDrawRichSwitzer(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  bottomBaselineY: number,
  maxWidth: number,
  fontSize = 40,
  lineHeight = 50,
  maxLines = 7
) {
  const words = tokenizeRichWords(text);
  if (words.length === 0) return;

  ctx.save();
  if ("letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "-1px";
  }

  const lines: RichWord[][] = [];
  let currentLine: RichWord[] = [];
  let currentWidth = 0;

  ctx.font = `400 ${fontSize}px "NawaSwitzer", system-ui, sans-serif`;
  const spaceWidth = ctx.measureText(" ").width;

  for (const word of words) {
    ctx.font = getSwitzerFont(word, fontSize);
    const wordWidth = ctx.measureText(word.text).width;
    const addedWidth = currentLine.length > 0 ? spaceWidth + wordWidth : wordWidth;

    if (currentLine.length > 0 && currentWidth + addedWidth > maxWidth) {
      lines.push(currentLine);
      if (lines.length >= maxLines) {
        break;
      }
      currentLine = [word];
      currentWidth = wordWidth;
    } else {
      currentLine.push(word);
      currentWidth += addedWidth;
    }
  }

  if (currentLine.length > 0 && lines.length < maxLines) {
    lines.push(currentLine);
  }

  const startY = bottomBaselineY - lines.length * lineHeight;

  ctx.fillStyle = "#F7FFF7";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  lines.forEach((line, lineIdx) => {
    let cursorX = x;
    const y = startY + lineIdx * lineHeight;
    line.forEach((word, wordIdx) => {
      if (wordIdx > 0) {
        cursorX += spaceWidth;
      }
      ctx.font = getSwitzerFont(word, fontSize);
      ctx.fillText(word.text, cursorX, y);
      cursorX += ctx.measureText(word.text).width;
    });
  });

  ctx.restore();
}

export async function renderCarouselSlide1(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  await ensureStudioFonts();

  ctx.fillStyle = "#161813";
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  const [img, onTopTemplate] = await Promise.all([
    loadCanvasImage(draft.imageUrl),
    loadCanvasImage("/templates/on-top-1.png"),
  ]);

  if (img) {
    drawCoverImage(
      ctx,
      img,
      0,
      0,
      IG_WIDTH,
      IG_HEIGHT,
      draft.photoX,
      draft.photoY,
      draft.photoZoom
    );
  }

  const headline = draft.coverHeadline.trim() || "Judul Berita / Gigs Nawaknow";
  const boxMaxW = IG_WIDTH - 144;
  const bandHeight = 365;
  const bottomPeek = 135;
  const bandY = IG_HEIGHT - bottomPeek - bandHeight;
  const textScale = draft.textSizeScale || 1;
  const offsetX = draft.textOffsetX || 0;
  const offsetY = draft.textOffsetY || 0;

  // Auto-fit font size inside the fixed 365px band matching dwp 26 1-2.jpg
  let fontSize = Math.round(62 * textScale);
  let lineHeight = Math.round(fontSize * 1.22);
  let lines: string[] = [];
  for (const baseSize of [62, 54, 48]) {
    fontSize = Math.round(baseSize * textScale);
    lineHeight = Math.round(fontSize * 1.22);
    ctx.font = `500 ${fontSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    lines = wrapTextLines(ctx, headline, boxMaxW, 4);
    if (lines.length * lineHeight <= bandHeight - 72) break;
  }

  ctx.fillStyle = palette.primaryBg;
  ctx.fillRect(0, bandY, IG_WIDTH, bandHeight);

  ctx.fillStyle = palette.primaryText;
  ctx.font = `500 ${fontSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  const textStartY =
    bandY + (bandHeight - lines.length * lineHeight) / 2 + 4 + offsetY;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 72 + offsetX, textStartY + idx * lineHeight);
  });

  if (onTopTemplate) {
    ctx.drawImage(onTopTemplate, 0, 0, IG_WIDTH, IG_HEIGHT);
  }
}

export async function renderCarouselSlide2(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  await ensureStudioFonts();

  ctx.fillStyle = palette.slide2BodyBg;
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  const headerH = 128;
  ctx.fillStyle = palette.slide2HeaderBg;
  ctx.fillRect(0, 0, IG_WIDTH, headerH);

  const [img, weeklyTemplate] = await Promise.all([
    loadCanvasImage(draft.secondaryImageUrl || draft.imageUrl),
    loadCanvasImage("/templates/weekly.png"),
  ]);

  if (weeklyTemplate) {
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

  const photoX = 86;
  const photoY = 160;
  const photoW = IG_WIDTH - photoX * 2;
  const photoH = 540;

  ctx.fillStyle = "#1E201B";
  ctx.fillRect(photoX, photoY, photoW, photoH);

  if (img) {
    drawCoverImage(
      ctx,
      img,
      photoX,
      photoY,
      photoW,
      photoH,
      draft.photoX,
      draft.photoY,
      draft.photoZoom
    );
  }

  const textScale = draft.textSizeScale || 1;
  const offsetX = draft.textOffsetX || 0;
  const offsetY = draft.textOffsetY || 0;
  const contentX = 86 + offsetX;
  const maxContentW = IG_WIDTH - 86 * 2;
  let cursorY = photoY + photoH + 56 + offsetY;

  ctx.fillStyle = palette.slide2BodyText;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  const subSize = Math.round(32 * textScale);
  const subLH = Math.round(42 * textScale);
  ctx.font = `500 ${subSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
  const subLines = wrapTextLines(ctx, draft.detailSubheading, maxContentW, 2);
  subLines.forEach((line) => {
    ctx.fillText(line, contentX, cursorY);
    cursorY += subLH;
  });

  cursorY += Math.round(24 * textScale);

  const bulletHeadSize = Math.round(30 * textScale);
  const bulletHeadLH = Math.round(42 * textScale);
  if (draft.bulletHeading.trim()) {
    ctx.font = `500 ${bulletHeadSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    ctx.fillText(draft.bulletHeading.trim(), contentX, cursorY);
    cursorY += bulletHeadLH;
  }

  const bullets = draft.bulletsText
    .split("\n")
    .map((b) => b.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 4);

  const bulletSize = Math.round(28 * textScale);
  const bulletLH = Math.round(37 * textScale);
  ctx.font = `500 ${bulletSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
  for (const b of bullets) {
    const wrapped = wrapTextLines(ctx, `• ${b}`, maxContentW, 2);
    for (const line of wrapped) {
      if (cursorY > IG_HEIGHT - 190) break;
      ctx.fillText(line, contentX, cursorY);
      cursorY += bulletLH;
    }
  }

  cursorY += Math.round(24 * textScale);

  if (draft.bottomHeading.trim() && cursorY < IG_HEIGHT - 120) {
    ctx.font = `500 ${bulletHeadSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    ctx.fillText(draft.bottomHeading.trim(), contentX, cursorY);
    cursorY += bulletHeadLH;
  }

  if (draft.bottomText.trim() && cursorY < IG_HEIGHT - 70) {
    const bottomSize = Math.round(27 * textScale);
    const bottomLH = Math.round(36 * textScale);
    ctx.font = `500 ${bottomSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const bottomLines = wrapTextLines(ctx, draft.bottomText, maxContentW, 4);
    for (const line of bottomLines) {
      if (cursorY > IG_HEIGHT - 48) break;
      ctx.fillText(line, contentX, cursorY);
      cursorY += bottomLH;
    }
  }
}

export async function renderReleaseSlide(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  await ensureStudioFonts();

  ctx.fillStyle = "#161813";
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  const [img, weeklyTemplate] = await Promise.all([
    loadCanvasImage(draft.imageUrl),
    loadCanvasImage("/templates/weekly.png"),
  ]);

  if (img) {
    drawCoverImage(
      ctx,
      img,
      0,
      0,
      IG_WIDTH,
      IG_HEIGHT,
      draft.photoX,
      draft.photoY,
      draft.photoZoom
    );
  }

  const footerH = 186;
  const footerY = IG_HEIGHT - footerH;

  if (weeklyTemplate) {
    if (palette.primaryBg.toUpperCase() === "#74121D") {
      ctx.drawImage(weeklyTemplate, 0, 0, IG_WIDTH, IG_HEIGHT);
    } else {
      ctx.drawImage(weeklyTemplate, 0, 0, IG_WIDTH, footerY, 0, 0, IG_WIDTH, footerY);
      ctx.fillStyle = palette.primaryBg;
      ctx.fillRect(0, footerY, IG_WIDTH, footerH);
      drawRecoloredWeeklyFooter(ctx, weeklyTemplate, footerY, footerH, palette.primaryText);
    }
  }

  const textScale = draft.textSizeScale || 1;
  const offsetX = draft.textOffsetX || 0;
  const offsetY = draft.textOffsetY || 0;
  const fontSize = Math.round(34 * textScale);
  const lineHeight = Math.round(43 * textScale);

  measureAndDrawRichSwitzer(
    ctx,
    draft.releaseLead,
    74 + offsetX,
    footerY - 38 + offsetY,
    IG_WIDTH - 140,
    fontSize,
    lineHeight,
    8
  );
}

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

  // Exact pixel measurements from Visual/contoh reels.png (1080x1920)
  const textScale = draft.textSizeScale || 1;
  const offsetX = draft.textOffsetX || 0;
  const offsetY = draft.textOffsetY || 0;
  const boxX = 140 + offsetX;
  const boxW = 810;
  const boxY = 1254 + offsetY;
  const boxH = 164;
  const padX = 26;

  ctx.save();

  let fontSize = Math.round(52 * textScale);
  let lineH = Math.round(fontSize * 1.18);
  let lines: string[] = [];
  for (const baseSize of [52, 46, 40]) {
    fontSize = Math.round(baseSize * textScale);
    lineH = Math.round(fontSize * 1.18);
    ctx.font = `800 ${fontSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    lines = wrapTextLines(ctx, hookText, boxW - padX * 2, 3);
    if (lines.length * lineH <= boxH - 28) break;
  }

  ctx.fillStyle = "#0C0F0A";
  ctx.beginPath();
  ctx.roundRect(boxX - 14, boxY + 19, boxW, boxH, [14, 0, 14, 18]);
  ctx.fill();

  ctx.fillStyle = palette.reelsBoxBg;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  if (reelsTemplate) {
    const srcTagX = 620;
    const srcTagY = 1184;
    const srcTagW = 330;
    const srcTagH = 70;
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

  ctx.fillStyle = palette.reelsBoxText;
  ctx.font = `800 ${fontSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const textStartY = boxY + (boxH - lines.length * lineH) / 2 + 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, boxX + padX, textStartY + idx * lineH);
  });

  ctx.restore();
}

export function drawReelsWatermark(
  ctx: CanvasRenderingContext2D,
  creditText: string,
  corner: "top-left" | "top-right" | "bottom-left" | "bottom-right" = "top-left"
) {
  const clean = creditText.trim();
  if (!clean) return;

  ctx.save();
  ctx.font = `500 28px "NawaSwitzer", system-ui, sans-serif`;
  const textW = ctx.measureText(clean).width;
  const padX = 20;
  const boxH = 48;
  const boxW = Math.min(REELS_WIDTH - 128, textW + padX * 2);

  let x = 64;
  let y = 104;
  if (corner === "top-right") {
    x = REELS_WIDTH - 64 - boxW;
    y = 104;
  } else if (corner === "bottom-left") {
    x = 64;
    y = REELS_HEIGHT - 360;
  } else if (corner === "bottom-right") {
    x = REELS_WIDTH - 164 - boxW;
    y = REELS_HEIGHT - 360;
  }

  ctx.fillStyle = "rgba(12, 15, 10, 0.58)";
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 999);
  ctx.fill();

  ctx.fillStyle = "rgba(247, 255, 247, 0.92)";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(clean, x + padX, y + boxH / 2 + 1, boxW - padX * 2);
  ctx.restore();
}

export async function renderReelsCanvas(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset,
  options: { transparent?: boolean; showHook?: boolean; showWatermark?: boolean } = {}
) {
  canvas.width = REELS_WIDTH;
  canvas.height = REELS_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  await ensureStudioFonts();

  ctx.clearRect(0, 0, REELS_WIDTH, REELS_HEIGHT);

  const [img, reelsTemplate] = await Promise.all([
    options.transparent ? Promise.resolve(null) : loadCanvasImage(draft.imageUrl),
    loadCanvasImage("/templates/contoh-reels.png"),
  ]);

  if (!options.transparent) {
    ctx.fillStyle = "#141612";
    ctx.fillRect(0, 0, REELS_WIDTH, REELS_HEIGHT);

    if (img) {
      drawCoverImage(
        ctx,
        img,
        0,
        0,
        REELS_WIDTH,
        REELS_HEIGHT,
        draft.photoX,
        draft.photoY,
        draft.photoZoom
      );
      ctx.fillStyle = "rgba(12, 15, 10, 0.25)";
      ctx.fillRect(0, 0, REELS_WIDTH, REELS_HEIGHT);
    }
  }

  if (options.showHook !== false) {
    drawReelsHookOverlay(ctx, draft, palette, reelsTemplate);
  }
  if (options.showWatermark !== false) {
    drawReelsWatermark(ctx, draft.videoCredit, draft.watermarkCorner);
  }
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string) {
  const triggerDownload = (href: string, shouldRevoke: boolean) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      if (shouldRevoke) {
        URL.revokeObjectURL(href);
      }
    }, 15000);
  };

  try {
    const dataUrl = canvas.toDataURL("image/png");
    const [header, base64] = dataUrl.split(",");
    if (base64) {
      const mimeMatch = header.match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : "image/png";
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mime });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, true);
      return;
    }
  } catch (err) {
    console.warn("[studio] synchronous toDataURL failed, trying toBlob:", err);
  }

  try {
    canvas.toBlob((blob) => {
      if (!blob) {
        alert("Gagal export PNG: canvas kosong atau gambar sumber memblokir akses.");
        return;
      }
      const url = URL.createObjectURL(blob);
      triggerDownload(url, true);
    }, "image/png");
  } catch (err) {
    console.error("[studio] downloadCanvasPng failed:", err);
    alert("Gagal download PNG. Coba upload ulang fotonya langsung dari komputer.");
  }
}

export async function exportVideoWithHook(
  videoUrl: string,
  draft: StudioDraft,
  palette: PalettePreset,
  hookSeconds = 3,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; ext: string }> {
  await ensureStudioFonts();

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
      drawReelsWatermark(ctx, draft.videoCredit, draft.watermarkCorner);

      onProgress?.(Math.min(99, Math.round((video.currentTime / duration) * 100)));
      requestAnimationFrame(drawFrame);
    };

    requestAnimationFrame(drawFrame);
  });

  recorder.stop();
  const blob = await done;
  return { blob, ext };
}
