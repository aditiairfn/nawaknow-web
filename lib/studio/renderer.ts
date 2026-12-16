import type { PalettePreset, StudioDraft } from "./presets";

export const IG_WIDTH = 1080;
export const IG_HEIGHT = 1350;
export const REELS_WIDTH = 1080;
export const REELS_HEIGHT = 1920;

// Official NAWAKNOW_GUIDELINE_V1_191024.pdf layout constants
export const NAWA_MARGIN = 50;
export const NAWA_GUTTER = 25;
export const NAWA_HIDDEN_AREA = 135; // 4:5 top & bottom hidden area (outside 1:1 profile crop)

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

  if (
    (resolved.startsWith("/templates/") || resolved.startsWith("/images/")) &&
    TEMPLATE_CACHE.has(resolved)
  ) {
    return TEMPLATE_CACHE.get(resolved) ?? null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (resolved.startsWith("/templates/") || resolved.startsWith("/images/")) {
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

/**
 * Enforces NAWAKNOW_GUIDELINE_V1_191024.pdf Color Pairings (p. 26):
 * Lime (#B9F005) is never paired on Day (#F7FFF7). Falls back to Burgundy (#74121D)
 * or the provided fallback color when a pairing would violate contrast/guideline rules.
 */
function getSafeGuidelineAccent(
  bgHex: string,
  preferredHex: string,
  fallbackHex: string
): string {
  const bg = bgHex.toUpperCase();
  const pref = preferredHex.toUpperCase();
  const fb = fallbackHex.toUpperCase();
  if (bg === "#F7FFF7" && pref === "#B9F005") {
    return fb !== "#F7FFF7" && fb !== "#B9F005" ? fallbackHex : "#74121D";
  }
  if (pref === bg) {
    return fb !== bg ? fallbackHex : bg === "#F7FFF7" ? "#74121D" : "#F7FFF7";
  }
  return preferredHex;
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
  for (const baseSize of [62, 54, 48, 42, 36]) {
    fontSize = Math.round(baseSize * textScale);
    lineHeight = Math.round(fontSize * 1.2);
    ctx.font = `500 ${fontSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const maxL = baseSize <= 42 ? 5 : 4;
    lines = wrapTextLines(ctx, headline, boxMaxW, maxL);
    if (lines.length * lineHeight <= bandHeight - 56) break;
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

async function drawCarouselHeaderAndPhoto(
  ctx: CanvasRenderingContext2D,
  imageUrl: string,
  draft: StudioDraft,
  palette: PalettePreset,
  cropOverride?: { x?: number; y?: number; zoom?: number }
): Promise<number> {
  ctx.fillStyle = palette.slide2BodyBg;
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  const headerH = NAWA_HIDDEN_AREA;
  ctx.fillStyle = palette.slide2HeaderBg;
  ctx.fillRect(0, 0, IG_WIDTH, headerH);

  const [img, weeklyTemplate] = await Promise.all([
    loadCanvasImage(imageUrl),
    loadCanvasImage("/templates/weekly.png"),
  ]);

  if (weeklyTemplate) {
    if (palette.slide2HeaderText.toUpperCase() === "#F7FFF7") {
      ctx.drawImage(
        weeklyTemplate,
        0,
        0,
        IG_WIDTH,
        128,
        0,
        3,
        IG_WIDTH,
        128
      );
    } else {
      drawTintedRegion(
        ctx,
        weeklyTemplate,
        0,
        0,
        IG_WIDTH,
        128,
        0,
        3,
        IG_WIDTH,
        128,
        palette.slide2HeaderText
      );
    }
  }

  const photoX = NAWA_MARGIN;
  const photoY = headerH + NAWA_GUTTER;
  const photoW = IG_WIDTH - photoX * 2;
  const photoH = 480;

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
      cropOverride?.x ?? draft.photoX,
      cropOverride?.y ?? draft.photoY,
      cropOverride?.zoom ?? draft.photoZoom
    );
  }

  return photoY + photoH;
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

  const isThreeSlide = draft.carouselSlideCount === 3;
  const slide2Img = draft.secondaryImageUrl || draft.imageUrl;
  const sameAsSlide1 = slide2Img === draft.imageUrl;
  const photoBottomY = await drawCarouselHeaderAndPhoto(
    ctx,
    slide2Img,
    draft,
    palette,
    sameAsSlide1
      ? {
          x: Math.min(0.85, (draft.photoX ?? 0.5) + 0.1),
          y: Math.max(0.15, (draft.photoY ?? 0.35) - 0.08),
          zoom: Math.min(2, (draft.photoZoom || 1) * 1.18),
        }
      : undefined
  );

  const textScale = draft.textSizeScale || 1;
  const offsetX = draft.textOffsetX || 0;
  const offsetY = draft.textOffsetY || 0;
  const contentX = NAWA_MARGIN + offsetX;
  const maxContentW = IG_WIDTH - NAWA_MARGIN * 2;
  const startY = photoBottomY + 42 + offsetY;
  const maxBottomY = IG_HEIGHT - NAWA_MARGIN;
  const availableH = Math.max(240, maxBottomY - startY);

  const bullets = draft.bulletsText
    .split("\n")
    .map((b) => b.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, isThreeSlide ? 5 : 4);

  const measureAndLayout = (fit: number) => {
    const s = textScale * fit;
    const subSize = Math.round(31 * s);
    const subLH = Math.round(41 * s);
    const headSize = Math.round(29 * s);
    const headLH = Math.round(39 * s);
    const bulletSize = Math.round(27 * s);
    const bulletLH = Math.round(36 * s);
    const bottomSize = Math.round(27 * s);
    const bottomLH = Math.round(36 * s);
    const gap = Math.round(24 * s);

    ctx.font = `500 ${subSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const subLines = draft.detailSubheading.trim()
      ? wrapTextLines(ctx, draft.detailSubheading.trim(), maxContentW, 2)
      : [];

    ctx.font = `500 ${headSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const bulletHeadLines = draft.bulletHeading.trim()
      ? wrapTextLines(ctx, draft.bulletHeading.trim(), maxContentW, 1)
      : [];

    ctx.font = `500 ${bulletSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const bulletLines: string[] = [];
    for (const b of bullets) {
      bulletLines.push(...wrapTextLines(ctx, `• ${b}`, maxContentW, 4));
    }

    ctx.font = `500 ${headSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const bottomHeadLines =
      !isThreeSlide && draft.bottomHeading.trim()
        ? wrapTextLines(ctx, draft.bottomHeading.trim(), maxContentW, 1)
        : [];

    ctx.font = `500 ${bottomSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const bottomLines =
      !isThreeSlide && draft.bottomText.trim()
        ? wrapTextLines(ctx, draft.bottomText.trim(), maxContentW, 6)
        : [];

    const totalH =
      subLines.length * subLH +
      (subLines.length > 0 && (bulletHeadLines.length > 0 || bulletLines.length > 0)
        ? gap
        : 0) +
      bulletHeadLines.length * headLH +
      bulletLines.length * bulletLH +
      (bottomHeadLines.length > 0 || bottomLines.length > 0 ? gap : 0) +
      bottomHeadLines.length * headLH +
      bottomLines.length * bottomLH;

    return {
      subSize,
      subLH,
      headSize,
      headLH,
      bulletSize,
      bulletLH,
      bottomSize,
      bottomLH,
      gap,
      subLines,
      bulletHeadLines,
      bulletLines,
      bottomHeadLines,
      bottomLines,
      totalH,
    };
  };

  let layout = measureAndLayout(1);
  for (const fit of [0.92, 0.85, 0.78, 0.72, 0.66]) {
    if (layout.totalH <= availableH) break;
    layout = measureAndLayout(fit);
  }

  let cursorY = startY;
  ctx.fillStyle = palette.slide2BodyText;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  if (layout.subLines.length > 0) {
    ctx.font = `500 ${layout.subSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    for (const line of layout.subLines) {
      ctx.fillText(line, contentX, cursorY);
      cursorY += layout.subLH;
    }
    if (layout.bulletHeadLines.length > 0 || layout.bulletLines.length > 0) {
      cursorY += layout.gap;
    }
  }

  if (layout.bulletHeadLines.length > 0) {
    ctx.font = `500 ${layout.headSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    for (const line of layout.bulletHeadLines) {
      if (cursorY + layout.headLH > maxBottomY) break;
      ctx.fillText(line, contentX, cursorY);
      cursorY += layout.headLH;
    }
  }

  if (layout.bulletLines.length > 0) {
    ctx.font = `500 ${layout.bulletSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    for (const line of layout.bulletLines) {
      if (cursorY + layout.bulletLH > maxBottomY) break;
      ctx.fillText(line, contentX, cursorY);
      cursorY += layout.bulletLH;
    }
  }

  if (layout.bottomHeadLines.length > 0 || layout.bottomLines.length > 0) {
    cursorY += layout.gap;
  }

  if (layout.bottomHeadLines.length > 0 && cursorY + layout.headLH <= maxBottomY) {
    ctx.font = `500 ${layout.headSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    for (const line of layout.bottomHeadLines) {
      ctx.fillText(line, contentX, cursorY);
      cursorY += layout.headLH;
    }
  }

  if (layout.bottomLines.length > 0) {
    ctx.font = `500 ${layout.bottomSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    for (const line of layout.bottomLines) {
      if (cursorY + layout.bottomLH > maxBottomY) break;
      ctx.fillText(line, contentX, cursorY);
      cursorY += layout.bottomLH;
    }
  }
}

export async function renderCarouselSlide3(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  await ensureStudioFonts();

  const slide3Img = draft.thirdImageUrl || draft.secondaryImageUrl || draft.imageUrl;
  const sameAsEarlier =
    slide3Img === draft.imageUrl || slide3Img === draft.secondaryImageUrl;
  const photoBottomY = await drawCarouselHeaderAndPhoto(
    ctx,
    slide3Img,
    draft,
    palette,
    sameAsEarlier
      ? {
          x: Math.max(0.15, (draft.photoX ?? 0.5) - 0.12),
          y: Math.min(0.85, (draft.photoY ?? 0.35) + 0.12),
          zoom: Math.min(2, (draft.photoZoom || 1) * 1.26),
        }
      : undefined
  );

  const textScale = draft.textSizeScale || 1;
  const offsetX = draft.textOffsetX || 0;
  const offsetY = draft.textOffsetY || 0;
  const contentX = NAWA_MARGIN + offsetX;
  const maxContentW = IG_WIDTH - NAWA_MARGIN * 2;
  const startY = photoBottomY + 42 + offsetY;
  const maxBottomY = IG_HEIGHT - 88;
  const availableH = Math.max(240, maxBottomY - startY);

  const measureAndLayout = (fit: number) => {
    const s = textScale * fit;
    const headSize = Math.round(31 * s);
    const headLH = Math.round(42 * s);
    const bodySize = Math.round(28 * s);
    const bodyLH = Math.round(39 * s);
    const gap = Math.round(18 * s);

    ctx.font = `500 ${headSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const headLines = draft.bottomHeading.trim()
      ? wrapTextLines(ctx, draft.bottomHeading.trim(), maxContentW, 2)
      : [];

    ctx.font = `500 ${bodySize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const bodyLines = draft.bottomText.trim()
      ? wrapTextLines(ctx, draft.bottomText.trim(), maxContentW, 14)
      : [];

    const totalH =
      headLines.length * headLH +
      (headLines.length > 0 && bodyLines.length > 0 ? gap : 0) +
      bodyLines.length * bodyLH;

    return { headSize, headLH, bodySize, bodyLH, gap, headLines, bodyLines, totalH };
  };

  let layout = measureAndLayout(1);
  for (const fit of [0.92, 0.85, 0.78, 0.72, 0.66]) {
    if (layout.totalH <= availableH) break;
    layout = measureAndLayout(fit);
  }

  let cursorY = startY;
  ctx.fillStyle = palette.slide2BodyText;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  if (layout.headLines.length > 0) {
    ctx.font = `500 ${layout.headSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    for (const line of layout.headLines) {
      ctx.fillText(line, contentX, cursorY);
      cursorY += layout.headLH;
    }
    cursorY += layout.gap;
  }

  ctx.font = `500 ${layout.bodySize}px "NawaApfel", "NawaSwitzer", sans-serif`;
  for (const line of layout.bodyLines) {
    if (cursorY + layout.bodyLH > maxBottomY) break;
    ctx.fillText(line, contentX, cursorY);
    cursorY += layout.bodyLH;
  }

  ctx.save();
  ctx.fillStyle = palette.slide2BodyText;
  ctx.globalAlpha = 0.5;
  ctx.font = `500 22px "NawaSwitzer", sans-serif`;
  ctx.fillText("now I know with nawaknow", contentX, IG_HEIGHT - 58);
  ctx.restore();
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

  // Bottom dark scrim so release lead text stays readable over any bright album artwork
  const leadScrim = ctx.createLinearGradient(0, footerY - 480, 0, footerY);
  leadScrim.addColorStop(0, "rgba(12, 15, 10, 0)");
  leadScrim.addColorStop(0.45, "rgba(12, 15, 10, 0.62)");
  leadScrim.addColorStop(1, "rgba(12, 15, 10, 0.9)");
  ctx.fillStyle = leadScrim;
  ctx.fillRect(0, footerY - 480, IG_WIDTH, 480);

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

export async function renderEventSlide(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  await ensureStudioFonts();

  const textScale = draft.textSizeScale || 1;
  const offsetX = draft.textOffsetX || 0;
  const offsetY = draft.textOffsetY || 0;

  const [img, weeklyTemplate] = await Promise.all([
    loadCanvasImage(draft.imageUrl),
    loadCanvasImage("/templates/weekly.png"),
  ]);

  if (draft.eventIsCover) {
    // SLIDE 1 — COVER WEEKLY GIGS (Pinterest-inspired Swiss-editorial poster + framed photo window)
    ctx.fillStyle = "#0C0F0A";
    ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

    // Subtle editorial Swiss grid lines

    ctx.save();
    ctx.strokeStyle = "rgba(247, 255, 247, 0.05)";
    ctx.lineWidth = 1;
    for (let gx = 76; gx < IG_WIDTH; gx += 116) {
      ctx.beginPath();
      ctx.moveTo(gx, 128);
      ctx.lineTo(gx, IG_HEIGHT - 132);
      ctx.stroke();
    }
    ctx.restore();

    // Top nawaknow header bar
    const headerH = 128;
    ctx.fillStyle = palette.slide2HeaderBg;
    ctx.fillRect(0, 0, IG_WIDTH, headerH);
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

    const x = 76 + offsetX;
    const maxW = IG_WIDTH - 152;

    // Top edition pill + right monospace tag
    const pillText = "PROGRAM MINGGUAN";
    ctx.font = `700 20px "NawaApfel", "NawaSwitzer", sans-serif`;
    const pillW = ctx.measureText(pillText).width + 32;
    const pillY = 166 + offsetY;
    ctx.fillStyle = palette.reelsBoxBg;
    ctx.beginPath();
    ctx.roundRect(x, pillY, pillW, 40, 6);
    ctx.fill();
    ctx.fillStyle = palette.reelsBoxText;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(pillText, x + 16, pillY + 21);

    ctx.save();
    ctx.fillStyle = "rgba(247, 255, 247, 0.55)";
    ctx.font = `500 20px "NawaSwitzer", sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("LIVE MUSIC & GIGS", IG_WIDTH - 76, pillY + 21);
    ctx.restore();

    // Giant stacked editorial title
    const rawTitle = (draft.eventCoverHeadline?.trim() || "WEEKLY\nGIGS!").toUpperCase();
    const explicitLines = rawTitle.includes("\n")
      ? rawTitle.split("\n").map((l) => l.trim()).filter(Boolean)
      : rawTitle === "WEEKLY GIGS!"
        ? ["WEEKLY", "GIGS!"]
        : wrapTextLines(ctx, rawTitle, maxW, 2);

    const titleSize = Math.round((explicitLines.length <= 2 ? 114 : 88) * textScale);
    const titleLH = Math.round(titleSize * 0.96);
    ctx.font = `800 ${titleSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    let ty = pillY + 62;
    explicitLines.forEach((line, idx) => {
      ctx.fillStyle = idx === explicitLines.length - 1 ? palette.reelsBoxBg : "#F7FFF7";
      ctx.fillText(line, x, ty, maxW);
      ty += titleLH;
    });

    // Hairline divider + Subtitle
    const ruleY = ty + 18;
    ctx.fillStyle = "rgba(247, 255, 247, 0.22)";
    ctx.fillRect(x, ruleY, maxW, 2);

    const coverSub =
      draft.eventCoverSubtitle?.trim() ||
      "AGENDA KONSER & PANGGUNG PILIHAN MINGGU INI";
    ctx.fillStyle = "rgba(247, 255, 247, 0.88)";
    ctx.font = `500 ${Math.round(27 * textScale)}px "NawaSwitzer", sans-serif`;
    const subLines = wrapTextLines(ctx, coverSub, maxW, 2);
    let subEndY = ruleY + 22;
    subLines.forEach((line, i) => {
      const ly = ruleY + 22 + i * Math.round(36 * textScale);
      ctx.fillText(line, x, ly);
      subEndY = ly + Math.round(36 * textScale);
    });

    // Framed Hero Photo Window in lower half
    const footerH = 124;
    const footerY = IG_HEIGHT - footerH;
    const frameY = Math.max(subEndY + 24, 580);
    const frameH = Math.max(260, footerY - frameY - 36);

    ctx.fillStyle = "#161813";
    ctx.beginPath();
    ctx.roundRect(76, frameY, maxW, frameH, 16);
    ctx.fill();

    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(76, frameY, maxW, frameH, 16);
      ctx.clip();
      drawCoverImage(
        ctx,
        img,
        76,
        frameY,
        maxW,
        frameH,
        draft.photoX,
        draft.photoY,
        draft.photoZoom
      );
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = "rgba(247, 255, 247, 0.08)";
      ctx.font = `700 28px "NawaApfel", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("UPLOAD FOTO PANGGUNG / POSTER UTAMA", IG_WIDTH / 2, frameY + frameH / 2);
      ctx.restore();
    }

    ctx.save();
    ctx.strokeStyle = "rgba(247, 255, 247, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(76, frameY, maxW, frameH, 16);
    ctx.stroke();
    ctx.restore();

    // Bottom editorial footer strip
    ctx.fillStyle = palette.primaryBg;
    ctx.fillRect(0, footerY, IG_WIDTH, footerH);

    ctx.fillStyle = palette.primaryText;
    ctx.font = `500 23px "NawaSwitzer", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("now I know with nawaknow", 76, footerY + footerH / 2);

    ctx.font = `800 28px "NawaApfel", "NawaSwitzer", sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("GESER →", IG_WIDTH - 76, footerY + footerH / 2 + 1);
    return;
  }

  // SLIDE 2..N — EVENT CARD (clean framed poster + structured info panel)
  ctx.fillStyle = palette.slide2BodyBg;
  ctx.fillRect(0, 0, IG_WIDTH, IG_HEIGHT);

  const headerH = 128;
  ctx.fillStyle = palette.slide2HeaderBg;
  ctx.fillRect(0, 0, IG_WIDTH, headerH);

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

  // Framed Event Poster (does NOT get covered by text)
  const posterX = 76;
  const posterY = 158;
  const posterW = IG_WIDTH - posterX * 2;
  const posterH = 620;

  ctx.fillStyle = "#161813";
  ctx.beginPath();
  ctx.roundRect(posterX, posterY, posterW, posterH, 16);
  ctx.fill();

  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(posterX, posterY, posterW, posterH, 16);
    ctx.clip();
    drawCoverImage(
      ctx,
      img,
      posterX,
      posterY,
      posterW,
      posterH,
      draft.photoX,
      draft.photoY,
      draft.photoZoom
    );
    ctx.restore();
  }

  const footerH = 112;
  const footerY = IG_HEIGHT - footerH;
  const infoStartY = posterY + posterH + 34 + offsetY;
  const x = 76 + offsetX;
  const maxW = IG_WIDTH - 152;
  const maxInfoY = footerY - 24;

  const badgeText = (
    draft.eventDateCity?.trim() || "SAB, 19 DES • JAKARTA"
  ).toUpperCase();
  const titleText =
    draft.eventTitle?.trim() || draft.coverHeadline.trim() || "Nama Event Musik";
  const metaText = draft.eventMeta?.trim() || "Venue • HTM • Lineup Artis";

  // Pill badge Date & City
  const badgeH = Math.round(42 * textScale);
  const badgeFontSize = Math.round(21 * textScale);
  ctx.font = `700 ${badgeFontSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
  const badgePadX = Math.round(18 * textScale);
  const badgeW = Math.min(maxW, ctx.measureText(badgeText).width + badgePadX * 2);

  ctx.fillStyle = palette.reelsBoxBg;
  ctx.beginPath();
  ctx.roundRect(x, infoStartY, badgeW, badgeH, 6);
  ctx.fill();

  ctx.fillStyle = palette.reelsBoxText;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, x + badgePadX, infoStartY + badgeH / 2 + 1, maxW - badgePadX * 2);

  let cursorY = infoStartY + badgeH + Math.round(18 * textScale);

  // Event Title
  let titleSize = Math.round(46 * textScale);
  let titleLH = Math.round(54 * textScale);
  let titleLines: string[] = [];
  for (const base of [46, 40, 34]) {
    titleSize = Math.round(base * textScale);
    titleLH = Math.round(titleSize * 1.16);
    ctx.font = `700 ${titleSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    titleLines = wrapTextLines(ctx, titleText, maxW, 2);
    if (cursorY + titleLines.length * titleLH <= maxInfoY - 60) break;
  }

  ctx.fillStyle = palette.slide2BodyText;
  ctx.textBaseline = "top";
  for (const line of titleLines) {
    if (cursorY + titleLH > maxInfoY) break;
    ctx.fillText(line, x, cursorY);
    cursorY += titleLH;
  }

  cursorY += Math.round(12 * textScale);

  // Venue / HTM / Lineup
  const metaSize = Math.round(26 * textScale);
  const metaLH = Math.round(35 * textScale);
  ctx.save();
  ctx.fillStyle = palette.slide2BodyText;
  ctx.globalAlpha = 0.85;
  ctx.font = `500 ${metaSize}px "NawaSwitzer", sans-serif`;
  const metaLines = wrapTextLines(ctx, metaText, maxW, 3);
  for (const line of metaLines) {
    if (cursorY + metaLH > maxInfoY) break;
    ctx.fillText(line, x, cursorY);
    cursorY += metaLH;
  }
  ctx.restore();

  // Clean bottom bar
  ctx.fillStyle = palette.primaryBg;
  ctx.fillRect(0, footerY, IG_WIDTH, footerH);

  ctx.fillStyle = palette.primaryText;
  ctx.font = `500 22px "NawaSwitzer", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    draft.eventBlurb?.trim() || "Agenda konser & gigs pilihan minggu ini • now I know with nawaknow",
    76,
    footerY + footerH / 2,
    620
  );

  ctx.font = `800 32px "NawaApfel", "NawaSwitzer", sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText("WEEKLY GIGS!", IG_WIDTH - 76, footerY + footerH / 2 + 1);
}

export async function renderQuoteSlide(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  const isStory = (draft.quoteAspect ?? "story") === "story";
  const targetH = isStory ? REELS_HEIGHT : IG_HEIGHT;
  canvas.width = IG_WIDTH;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  await ensureStudioFonts();

  ctx.fillStyle = "#0C0F0A";
  ctx.fillRect(0, 0, IG_WIDTH, targetH);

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
      targetH,
      draft.photoX,
      draft.photoY,
      draft.photoZoom
    );
    const scrim = ctx.createLinearGradient(0, 0, 0, targetH);
    scrim.addColorStop(0, "rgba(12, 15, 10, 0.65)");
    scrim.addColorStop(0.5, "rgba(12, 15, 10, 0.72)");
    scrim.addColorStop(1, "rgba(12, 15, 10, 0.94)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, IG_WIDTH, targetH);
  } else {
    ctx.save();
    ctx.strokeStyle = "rgba(247, 255, 247, 0.05)";
    ctx.lineWidth = 1;
    for (let gx = 80; gx < IG_WIDTH; gx += 116) {
      ctx.beginPath();
      ctx.moveTo(gx, 128);
      ctx.lineTo(gx, targetH - 112);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Top nawaknow header bar
  const headerH = isStory ? 128 : NAWA_HIDDEN_AREA;
  ctx.fillStyle = palette.slide2HeaderBg;
  ctx.fillRect(0, 0, IG_WIDTH, headerH);
  if (weeklyTemplate) {
    const barOffsetY = Math.round((headerH - 128) / 2);
    if (palette.slide2HeaderText.toUpperCase() === "#F7FFF7") {
      ctx.drawImage(weeklyTemplate, 0, 0, IG_WIDTH, 128, 0, barOffsetY, IG_WIDTH, 128);
    } else {
      drawTintedRegion(
        ctx,
        weeklyTemplate,
        0,
        0,
        IG_WIDTH,
        128,
        0,
        barOffsetY,
        IG_WIDTH,
        128,
        palette.slide2HeaderText
      );
    }
  }

  const textScale = draft.textSizeScale || 1;
  const offsetX = draft.textOffsetX || 0;
  const offsetY = draft.textOffsetY || 0;
  const x = NAWA_MARGIN + offsetX;
  const maxW = IG_WIDTH - NAWA_MARGIN * 2;
  const footerH = isStory ? 160 : NAWA_HIDDEN_AREA;
  const footerY = targetH - footerH;
  const topStart = isStory ? 280 : 210;

  // Giant quotation mark
  ctx.fillStyle = palette.reelsBoxBg;
  ctx.font = `800 ${Math.round(136 * textScale)}px "NawaApfel", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("“", x - 6, topStart + offsetY);

  // Auto-fit Quote text
  const rawQuote =
    draft.quoteText?.trim() ||
    draft.coverHeadline.trim() ||
    "Musik adalah cara paling jujur buat ngomongin hal yang nggak bisa dijelasin kata-kata.";

  const quoteStartY = topStart + 115;
  let quoteSize = Math.round(58 * textScale);
  let quoteLH = Math.round(quoteSize * 1.24);
  let quoteLines: string[] = [];
  for (const base of [58, 50, 44, 38, 32]) {
    quoteSize = Math.round(base * textScale);
    quoteLH = Math.round(quoteSize * 1.24);
    ctx.font = `600 ${quoteSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    quoteLines = wrapTextLines(ctx, rawQuote, maxW, isStory ? 10 : 8);
    if (quoteLines.length * quoteLH <= footerY - quoteStartY - 240) break;
  }

  ctx.fillStyle = "#F7FFF7";
  let cy = quoteStartY + offsetY;
  for (const line of quoteLines) {
    if (cy + quoteLH > footerY - 220) break;
    ctx.fillText(line, x, cy);
    cy += quoteLH;
  }

  // Divider + Author & Context
  const ruleY = Math.max(cy + 40, footerY - (isStory ? 240 : 170));
  ctx.fillStyle = palette.reelsBoxBg;
  ctx.fillRect(x, ruleY, 72, 5);

  const author = (draft.quoteAuthor?.trim() || "Nama Artis").toUpperCase();
  const context = draft.quoteContext?.trim() || "Wawancara Eksklusif • Nawaknow";

  ctx.fillStyle = "#F7FFF7";
  ctx.font = `700 ${Math.round(30 * textScale)}px "NawaApfel", "NawaSwitzer", sans-serif`;
  ctx.fillText(author, x, ruleY + 24, maxW);

  ctx.save();
  ctx.fillStyle = "#F7FFF7";
  ctx.globalAlpha = 0.72;
  ctx.font = `400 ${Math.round(24 * textScale)}px "NawaSwitzer", sans-serif`;
  ctx.fillText(context, x, ruleY + 64, maxW);
  ctx.restore();

  // Footer strip
  ctx.fillStyle = palette.primaryBg;
  ctx.fillRect(0, footerY, IG_WIDTH, footerH);

  ctx.fillStyle = palette.primaryText;
  ctx.font = `500 22px "NawaSwitzer", sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillText("now I know with nawaknow", x, footerY + footerH / 2);

  ctx.font = `800 22px "NawaApfel", "NawaSwitzer", sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText("@nawaknow", IG_WIDTH - NAWA_MARGIN, footerY + footerH / 2 + 1);
}

function drawSubtleGrain(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const tileSize = 96;
  const tile = document.createElement("canvas");
  tile.width = tileSize;
  tile.height = tileSize;
  const tctx = tile.getContext("2d");
  if (!tctx) return;

  const imgData = tctx.createImageData(tileSize, tileSize);
  const data = imgData.data;
  let seed = 1337;
  for (let i = 0; i < data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = seed & 255;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 10; // ~4% subtle tactile film grain
  }
  tctx.putImageData(imgData, 0, 0);

  const pattern = ctx.createPattern(tile, "repeat");
  if (!pattern) return;
  ctx.save();
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export async function renderChartSlide(
  canvas: HTMLCanvasElement,
  draft: StudioDraft,
  palette: PalettePreset
) {
  await ensureStudioFonts();
  canvas.width = IG_WIDTH;
  canvas.height = IG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const entries = (draft.chartEntries || []).slice(0, 5);
  const headerBg = palette.slide2HeaderBg;
  const headerText = palette.slide2HeaderText;
  const bodyBg = palette.slide2BodyBg;
  const bodyText = palette.slide2BodyText;
  const rankColor = getSafeGuidelineAccent(
    bodyBg,
    bodyBg.toUpperCase() === "#F7FFF7" && headerBg.toUpperCase() !== "#F7FFF7"
      ? headerBg
      : palette.reelsBoxBg,
    headerBg
  );
  const headerAccent = getSafeGuidelineAccent(
    headerBg,
    palette.reelsBoxBg,
    headerText
  );

  const padX = NAWA_MARGIN;
  const contentW = IG_WIDTH - padX * 2;
  const topBarH = NAWA_HIDDEN_AREA;
  const headerH = 472;
  const textScale = draft.textSizeScale || 1;

  // Load official Nawaknow header logo + all 5 artworks in parallel
  const [weeklyTemplate, ...artworks] = await Promise.all([
    loadCanvasImage("/templates/weekly.png"),
    ...entries.map((entry) =>
      entry.imageUrl ? loadCanvasImage(entry.imageUrl) : Promise.resolve(null)
    ),
  ]);

  // 1. Solid Color-Block Split (Header + Editorial Body)
  ctx.fillStyle = headerBg;
  ctx.fillRect(0, 0, IG_WIDTH, headerH);

  ctx.fillStyle = bodyBg;
  ctx.fillRect(0, headerH, IG_WIDTH, IG_HEIGHT - headerH);

  // Official Nawaknow Logo Bar inside 4:5 Top Hidden Area (0..135px)
  if (weeklyTemplate) {
    if (headerText.toUpperCase() === "#F7FFF7") {
      ctx.drawImage(weeklyTemplate, 0, 0, IG_WIDTH, 128, 0, 3, IG_WIDTH, 128);
    } else {
      drawTintedRegion(
        ctx,
        weeklyTemplate,
        0,
        0,
        IG_WIDTH,
        128,
        0,
        3,
        IG_WIDTH,
        128,
        headerText
      );
    }
  }

  const heroArtSize = 316;
  const heroArtX = IG_WIDTH - padX - heroArtSize;
  const heroArtY = headerH - heroArtSize + 44; // overlaps 44px into editorial body

  // Oversized Outline "01" Graphic Peeking Boldly Above & Left of Hero Cover
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, topBarH, IG_WIDTH, headerH - topBarH);
  ctx.clip();
  ctx.font = `800 330px "NawaApfel", "NawaSwitzer", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.lineWidth = 3;
  ctx.strokeStyle = headerText;
  ctx.globalAlpha = 0.36;
  ctx.strokeText("01", heroArtX - 10, topBarH - 34);
  ctx.restore();

  // Clean flat editorial cutout frame (no heavy drop shadow per Guideline p. 21)
  ctx.fillStyle = bodyBg;
  ctx.fillRect(heroArtX - 6, heroArtY - 6, heroArtSize + 12, heroArtSize + 12);

  if (artworks[0]) {
    drawCoverImage(ctx, artworks[0], heroArtX, heroArtY, heroArtSize, heroArtSize);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(heroArtX, heroArtY, heroArtSize, heroArtSize);
  }

  // Left Header: Big Confident Chart Title + Date
  const leftMaxW = heroArtX - padX - 42;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  const dateLabel = (
    draft.chartSubtitle?.trim() ||
    new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  ).toUpperCase();

  ctx.fillStyle = headerAccent;
  ctx.font = `700 17px "NawaSwitzer", sans-serif`;
  ctx.fillText(dateLabel, padX, topBarH + 26, leftMaxW);

  const chartHeadline = (
    draft.chartTitle?.trim() || "TOP 5 LAGU INDONESIA"
  ).toUpperCase();
  const headSize = Math.round(68 * Math.min(1.06, Math.max(0.84, textScale)));
  ctx.fillStyle = headerText;
  ctx.font = `800 ${headSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
  const headLines = wrapTextLines(ctx, chartHeadline, leftMaxW).slice(0, 3);
  const lineH = Math.round(headSize * 1.03);
  let hy = topBarH + 60;
  for (const line of headLines) {
    ctx.fillText(line, padX, hy, leftMaxW);
    hy += lineH;
  }

  ctx.fillStyle = headerAccent;
  ctx.fillRect(padX, Math.min(headerH - 36, hy + 20), 72, 6);

  // 2. Clean Ranked List (#01 - #05) All Together on Editorial Paper
  const listTop = headerH + 54;
  const footerY = IG_HEIGHT - 82;
  const rowH = Math.floor((footerY - listTop - 10) / 5);

  for (let i = 0; i < 5; i++) {
    const entry = entries[i];
    const ry = listTop + i * rowH;

    if (i === 0) {
      // Subtle highlight band + bold left accent bar so #1 pops immediately
      ctx.save();
      ctx.fillStyle = bodyText;
      ctx.globalAlpha = 0.055;
      ctx.fillRect(padX, ry + 4, contentW, rowH - 8);
      ctx.restore();
      ctx.fillStyle = rankColor;
      ctx.fillRect(padX, ry + 4, 6, rowH - 8);
    } else {
      ctx.save();
      ctx.fillStyle = bodyText;
      ctx.globalAlpha = 0.14;
      ctx.fillRect(padX, ry, contentW, 1);
      ctx.restore();
    }
    if (!entry) continue;

    // Rank Number (01..05)
    ctx.fillStyle = i === 0 ? rankColor : bodyText;
    ctx.font = `800 ${i === 0 ? 48 : 44}px "NawaApfel", "NawaSwitzer", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`0${i + 1}`, padX + (i === 0 ? 18 : 4), ry + rowH / 2 + 2);

    // Crisp Square Album Cover (96x96) with 1px hairline border
    const thumbSize = 96;
    const thumbX = padX + 94;
    const thumbY = ry + (rowH - thumbSize) / 2;
    const img = artworks[i];
    if (img) {
      drawCoverImage(ctx, img, thumbX, thumbY, thumbSize, thumbSize);
    } else {
      ctx.save();
      ctx.fillStyle = bodyText;
      ctx.globalAlpha = 0.08;
      ctx.fillRect(thumbX, thumbY, thumbSize, thumbSize);
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = bodyText;
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 1;
    ctx.strokeRect(thumbX + 0.5, thumbY + 0.5, thumbSize - 1, thumbSize - 1);
    ctx.restore();

    // Track & Artist (Auto-wrap up to 2 lines without horizontal squashing)
    const tx = thumbX + thumbSize + 24;
    const maxTitleW = padX + contentW - tx - 12;
    const trackText = entry.track || "Judul Lagu";

    ctx.fillStyle = bodyText;
    ctx.textBaseline = "top";
    const baseSize = i === 0 ? 34 : 31;
    ctx.font = `700 ${baseSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const fitsSingleLine = ctx.measureText(trackText).width <= maxTitleW;
    const trackSize = fitsSingleLine ? baseSize : 27;
    const trackLineH = fitsSingleLine ? baseSize + 4 : 30;
    ctx.font = `700 ${trackSize}px "NawaApfel", "NawaSwitzer", sans-serif`;
    const trackLines = fitsSingleLine
      ? [trackText]
      : wrapTextLines(ctx, trackText, maxTitleW).slice(0, 2);
    const blockH = trackLines.length * trackLineH + 26;
    let ty = ry + Math.max(10, (rowH - blockH) / 2);

    for (const line of trackLines) {
      ctx.fillText(line, tx, ty);
      ty += trackLineH;
    }

    ctx.save();
    ctx.fillStyle = bodyText;
    ctx.globalAlpha = 0.65;
    ctx.font = `400 22px "NawaSwitzer", sans-serif`;
    ctx.fillText(entry.artist || "Nama Artis", tx, ty + 3, maxTitleW);
    ctx.restore();
  }

  // 3. Minimal Editorial Footer with Single Official Slogan
  ctx.save();
  ctx.fillStyle = bodyText;
  ctx.globalAlpha = 0.16;
  ctx.fillRect(padX, footerY, contentW, 1);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = bodyText;
  ctx.globalAlpha = 0.72;
  ctx.font = `600 19px "NawaSwitzer", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("now I know with nawaknow", padX, footerY + 42);

  ctx.globalAlpha = 1;
  ctx.font = `800 19px "NawaApfel", "NawaSwitzer", sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText("@nawaknow", IG_WIDTH - padX, footerY + 42);
  ctx.restore();

  // 4. Subtle Tactile Film/Paper Grain
  drawSubtleGrain(ctx, IG_WIDTH, IG_HEIGHT);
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
