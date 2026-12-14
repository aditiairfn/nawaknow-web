"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { upload } from "@vercel/blob/client";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Film,
  Flame,
  ImagePlus,
  Layers,
  Link2,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

import type { MusicFeedItem } from "@/lib/music-feed";
import {
  buildDraftFromArticle,
  NAWA_COLORS,
  PALETTE_PRESETS,
  suggestPresetForCategory,
  type PalettePreset,
  type StudioDraft,
  type StudioTemplate,
  type WatermarkCorner,
} from "@/lib/studio/presets";
import {
  downloadCanvasPng,
  exportVideoWithHook,
  renderCarouselSlide1,
  renderCarouselSlide2,
  renderReelsCanvas,
  renderReleaseSlide,
} from "@/lib/studio/renderer";
import { Button } from "@/components/ui/button";

interface StudioWorkspaceProps {
  articles: MusicFeedItem[];
}

const TEMPLATE_OPTIONS: {
  id: StudioTemplate;
  label: string;
  desc: string;
  size: string;
}[] = [
  {
    id: "carousel",
    label: "Carousel Berita / Gigs",
    desc: "2 Slide (Cover + Ringkasan)",
    size: "1080×1350",
  },
  {
    id: "release",
    label: "NAWRELEASE!",
    desc: "Khusus Rilisan Lagu / Album",
    size: "1080×1350",
  },
  {
    id: "reels",
    label: "Reels Hook 3 Detik",
    desc: "Overlay / Video YouTube 9:16",
    size: "1080×1920",
  },
];

interface ShortSearchItem {
  id: string;
  url: string;
  title: string;
  duration: number;
  viewCount: number;
  uploader: string;
  thumbnail: string;
}

interface ReleaseSlideDraft {
  id: string;
  articleId?: string;
  title: string;
  igTag?: string;
  imageUrl: string;
  secondaryImageUrl: string;
  releaseLead: string;
  releaseBlurb: string;
  photoX: number;
  photoY: number;
  photoZoom: number;
  textSizeScale: number;
  textOffsetX: number;
  textOffsetY: number;
}

function parseIgTagList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map((v) => v.trim().replace(/^@+/, ""))
    .filter(Boolean);
}

function extractArtistIgHandles(item?: MusicFeedItem): string {
  if (!item) return "";
  const text = [item.excerpt, ...(item.body || []), item.url].join(" ");
  const ignored = new Set([
    "nawaknow",
    "nawaknow_id",
    "pophariini",
    "whiteboardjournal",
    "p",
    "reel",
    "reels",
    "stories",
    "explore",
    "tv",
    "accounts",
  ]);
  const found: string[] = [];

  const igUrlMatches = text.matchAll(
    /instagram\.com\/([a-zA-Z0-9._]{2,30})/gi
  );
  for (const m of igUrlMatches) {
    const handle = m[1].replace(/\.+$/, "").toLowerCase();
    if (!ignored.has(handle) && !found.includes(handle)) {
      found.push(handle);
    }
  }

  const mentionMatches = text.matchAll(/(?:^|\s)@([a-zA-Z0-9._]{2,30})\b/g);
  for (const m of mentionMatches) {
    const handle = m[1].replace(/\.+$/, "").toLowerCase();
    if (!ignored.has(handle) && !found.includes(handle)) {
      found.push(handle);
    }
  }

  return found
    .slice(0, 2)
    .map((h) => `@${h}`)
    .join(", ");
}

function toReleaseSlide(
  d: StudioDraft,
  article?: MusicFeedItem
): ReleaseSlideDraft {
  return {
    id: `rel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    articleId: article?.id,
    title: article?.title || "Rilisan Baru",
    igTag: extractArtistIgHandles(article),
    imageUrl: d.imageUrl,
    secondaryImageUrl: d.secondaryImageUrl,
    releaseLead: d.releaseLead,
    releaseBlurb: d.releaseBlurb,
    photoX: d.photoX,
    photoY: d.photoY,
    photoZoom: d.photoZoom,
    textSizeScale: d.textSizeScale,
    textOffsetX: d.textOffsetX,
    textOffsetY: d.textOffsetY,
  };
}

function applyReleaseSlideToDraft(
  base: StudioDraft,
  slide: ReleaseSlideDraft
): StudioDraft {
  return {
    ...base,
    imageUrl: slide.imageUrl,
    secondaryImageUrl: slide.secondaryImageUrl,
    releaseLead: slide.releaseLead,
    releaseBlurb: slide.releaseBlurb,
    photoX: slide.photoX,
    photoY: slide.photoY,
    photoZoom: slide.photoZoom,
    textSizeScale: slide.textSizeScale,
    textOffsetX: slide.textOffsetX,
    textOffsetY: slide.textOffsetY,
  };
}

const SHORTS_PRESET_QUERIES = [
  { label: "Konser Viral", query: "konser musik indonesia pecah" },
  { label: "Panggung Indie", query: "live konser indie indonesia" },
  { label: "Musisi & Studio", query: "musisi producer studio indonesia" },
  { label: "Cover & Jamming", query: "cover lagu jamming viral indonesia" },
  { label: "Drummer / Skill", query: "drummer gitaris skill konser" },
];

function formatCompactViews(views: number): string {
  if (!views) return "Viral";
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M views`;
  if (views >= 1_000) return `${Math.round(views / 1_000)}K views`;
  return `${views} views`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function StudioWorkspace({ articles }: StudioWorkspaceProps) {
  const [feedArticles, setFeedArticles] = useState<MusicFeedItem[]>(articles);
  const [refreshingFeed, setRefreshingFeed] = useState(false);
  const initialArticle = articles[0];
  const [selectedId, setSelectedId] = useState<string>(initialArticle?.id ?? "");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  const [draft, setDraft] = useState<StudioDraft>(() =>
    initialArticle
      ? buildDraftFromArticle(initialArticle)
      : {
          template: "carousel",
          category: "News",
          imageUrl: "",
          secondaryImageUrl: "",
          photoX: 0.5,
          photoY: 0.35,
          photoZoom: 1,
          textSizeScale: 1,
          textOffsetX: 0,
          textOffsetY: 0,
          coverHeadline: "Judul Berita Nawaknow",
          detailSubheading: "Sorotan Musik Lokal",
          bulletHeading: "✨ Poin Penting:",
          bulletsText: "Poin pertama\nPoin kedua\nPoin ketiga",
          bottomHeading: "🎧 Konteks & Detail:",
          bottomText: "Ringkasan informasi untuk pembaca Nawaknow.",
          releaseLead: "Artis merilis single terbaru minggu ini.",
          releaseBlurb:
            "Rilis mingguan dari nawaknow adalah inisiatif yang bertujuan untuk memperkenalkan dan mempromosikan lagu-lagu baru setiap minggu.",
          reelsHook: "AKHIRNYA RILIS JUGA MINGGU INI",
          videoCredit: "",
          watermarkCorner: "top-left",
          caption: "#Nawaknow #MusikIndonesia",
          sourceLabel: "Redaksi Nawaknow",
        }
  );
  const [releaseSlides, setReleaseSlides] = useState<ReleaseSlideDraft[]>(() => [
    toReleaseSlide(draft, initialArticle),
  ]);
  const [activeReleaseIndex, setActiveReleaseIndex] = useState(0);
  const lastReleaseIndexRef = useRef(0);

  const [palette, setPalette] = useState<PalettePreset>(() =>
    initialArticle
      ? suggestPresetForCategory(initialArticle.category)
      : PALETTE_PRESETS[0]
  );

  const [reelsPreviewTransparent, setReelsPreviewTransparent] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"pending" | "all" | "done">("pending");
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [aiApiKey, setAiApiKey] = useState<string>("");
  const [showAiKeyInput, setShowAiKeyInput] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string>("");
  const [aiHookOptions, setAiHookOptions] = useState<string[]>([]);
  const [videoFileUrl, setVideoFileUrl] = useState<string>("");
  const [videoFileName, setVideoFileName] = useState<string>("");
  const [videoSourceUrl, setVideoSourceUrl] = useState<string>("");
  const [videoStartTime, setVideoStartTime] = useState<string>("");
  const [videoEndTime, setVideoEndTime] = useState<string>("");
  const [fetchingVideo, setFetchingVideo] = useState(false);
  const [videoFetchError, setVideoFetchError] = useState<string>("");
  const [shortsQuery, setShortsQuery] = useState<string>("konser musik indonesia pecah");
  const [shortsResults, setShortsResults] = useState<ShortSearchItem[]>([]);
  const [searchingShorts, setSearchingShorts] = useState(false);
  const [shortsSearchError, setShortsSearchError] = useState<string>("");
  const [hookSeconds, setHookSeconds] = useState<number>(3);
  const [previewShowHook, setPreviewShowHook] = useState<boolean>(true);
  const [renderProgress, setRenderProgress] = useState<number | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [postingIg, setPostingIg] = useState(false);
  const [alsoPostToFacebook, setAlsoPostToFacebook] = useState(false);
  const [igPostStatus, setIgPostStatus] = useState<string>("");
  const [igPostResult, setIgPostResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const slide1Ref = useRef<HTMLCanvasElement | null>(null);
  const slide2Ref = useRef<HTMLCanvasElement | null>(null);
  const releaseRef = useRef<HTMLCanvasElement | null>(null);
  const reelsRef = useRef<HTMLCanvasElement | null>(null);
  const hydratedStorageRef = useRef(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedDone = localStorage.getItem("nawa-studio-done-ids");
        if (savedDone) {
          const parsed = JSON.parse(savedDone) as unknown;
          if (Array.isArray(parsed)) {
            setDoneIds(parsed.filter((v): v is string => typeof v === "string"));
          }
        }
        const savedKey = localStorage.getItem("nawa-studio-ai-key");
        if (savedKey) setAiApiKey(savedKey);

        const savedStudio = localStorage.getItem("nawa-studio-draft-v1");
        if (savedStudio) {
          const parsed = JSON.parse(savedStudio) as {
            selectedId?: string;
            draft?: StudioDraft;
            releaseSlides?: ReleaseSlideDraft[];
            activeReleaseIndex?: number;
            paletteId?: string;
          };
          if (parsed.selectedId) setSelectedId(parsed.selectedId);
          if (parsed.draft) setDraft(parsed.draft);
          if (Array.isArray(parsed.releaseSlides) && parsed.releaseSlides.length > 0) {
            setReleaseSlides(parsed.releaseSlides);
            const idx = Math.min(
              Math.max(0, parsed.activeReleaseIndex ?? 0),
              parsed.releaseSlides.length - 1
            );
            lastReleaseIndexRef.current = idx;
            setActiveReleaseIndex(idx);
          }
          if (parsed.paletteId) {
            const matched = PALETTE_PRESETS.find((p) => p.id === parsed.paletteId);
            if (matched) setPalette(matched);
          }
        }
      } catch {
        // ignore storage errors
      } finally {
        hydratedStorageRef.current = true;
      }
    });
  }, []);

  useEffect(() => {
    if (!hydratedStorageRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          "nawa-studio-draft-v1",
          JSON.stringify({
            selectedId,
            draft,
            releaseSlides,
            activeReleaseIndex,
            paletteId: palette.id,
          })
        );
      } catch {
        // ignore quota errors
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [selectedId, draft, releaseSlides, activeReleaseIndex, palette.id]);

  const doneSet = useMemo(() => new Set(doneIds), [doneIds]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return feedArticles.filter((a) => {
      const isDone = doneSet.has(a.id);
      if (statusFilter === "pending" && isDone) return false;
      if (statusFilter === "done" && !isDone) return false;
      const catMatch =
        categoryFilter === "All" ||
        a.category.toLowerCase() === categoryFilter.toLowerCase();
      if (!catMatch) return false;
      if (!q) return true;
      return `${a.title} ${a.source} ${a.category}`.toLowerCase().includes(q);
    });
  }, [feedArticles, searchQuery, categoryFilter, statusFilter, doneSet]);

  // Re-render active canvases whenever draft, palette, or mode changes
  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      if (cancelled) return;
      if (draft.template === "carousel") {
        if (slide1Ref.current) {
          await renderCarouselSlide1(slide1Ref.current, draft, palette);
        }
        if (slide2Ref.current) {
          await renderCarouselSlide2(slide2Ref.current, draft, palette);
        }
      } else if (draft.template === "release") {
        if (releaseRef.current) {
          await renderReleaseSlide(releaseRef.current, draft, palette);
        }
      } else if (draft.template === "reels") {
        if (reelsRef.current) {
          await renderReelsCanvas(reelsRef.current, draft, palette, {
            transparent: reelsPreviewTransparent || Boolean(videoFileUrl),
            showHook: reelsPreviewTransparent || !videoFileUrl ? true : previewShowHook,
          });
        }
      }
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [draft, palette, reelsPreviewTransparent, videoFileUrl, previewShowHook]);

  useEffect(() => {
    if (draft.template !== "release") return;
    if (lastReleaseIndexRef.current !== activeReleaseIndex) {
      lastReleaseIndexRef.current = activeReleaseIndex;
      return;
    }
    setReleaseSlides((prev) =>
      prev.map((slide, idx) =>
        idx === activeReleaseIndex
          ? {
              ...slide,
              imageUrl: draft.imageUrl,
              secondaryImageUrl: draft.secondaryImageUrl,
              releaseLead: draft.releaseLead,
              releaseBlurb: draft.releaseBlurb,
              photoX: draft.photoX,
              photoY: draft.photoY,
              photoZoom: draft.photoZoom,
              textSizeScale: draft.textSizeScale,
              textOffsetX: draft.textOffsetX,
              textOffsetY: draft.textOffsetY,
            }
          : slide
      )
    );
  }, [
    activeReleaseIndex,
    draft.template,
    draft.imageUrl,
    draft.secondaryImageUrl,
    draft.releaseLead,
    draft.releaseBlurb,
    draft.photoX,
    draft.photoY,
    draft.photoZoom,
    draft.textSizeScale,
    draft.textOffsetX,
    draft.textOffsetY,
  ]);

  const handleSelectReleaseSlide = (idx: number) => {
    const target = releaseSlides[idx];
    if (!target) return;
    setActiveReleaseIndex(idx);
    setDraft((prev) => applyReleaseSlideToDraft(prev, target));
  };

  const handleAddArticleToReleaseCarousel = (item: MusicFeedItem) => {
    if (releaseSlides.length >= 10) return;
    const itemDraft = buildDraftFromArticle(item);
    const nextSlide = toReleaseSlide(itemDraft, item);
    const nextIndex = releaseSlides.length;
    setReleaseSlides((prev) => [...prev, nextSlide]);
    setActiveReleaseIndex(nextIndex);
    setSelectedId(item.id);
    setDraft((prev) => ({
      ...applyReleaseSlideToDraft(prev, nextSlide),
      template: "release",
    }));
  };

  const handleAddBlankReleaseSlide = () => {
    if (releaseSlides.length >= 10) return;
    const nextSlide: ReleaseSlideDraft = {
      id: `rel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: `Slide ${releaseSlides.length + 1}`,
      imageUrl: "",
      secondaryImageUrl: "",
      releaseLead:
        "**Nama Artis** resmi merilis single terbaru bertajuk *“Judul Lagu”*.",
      releaseBlurb: draft.releaseBlurb,
      photoX: 0.5,
      photoY: 0.35,
      photoZoom: 1,
      textSizeScale: 1,
      textOffsetX: 0,
      textOffsetY: 0,
    };
    const nextIndex = releaseSlides.length;
    setReleaseSlides((prev) => [...prev, nextSlide]);
    setActiveReleaseIndex(nextIndex);
    setDraft((prev) => applyReleaseSlideToDraft(prev, nextSlide));
  };

  const handleRemoveReleaseSlide = (idx: number) => {
    if (releaseSlides.length <= 1) return;
    const nextSlides = releaseSlides.filter((_, i) => i !== idx);
    const nextIdx = Math.min(idx, nextSlides.length - 1);
    setReleaseSlides(nextSlides);
    setActiveReleaseIndex(nextIdx);
    setDraft((prev) => applyReleaseSlideToDraft(prev, nextSlides[nextIdx]));
  };

  const handleMoveReleaseSlide = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= releaseSlides.length) return;
    const nextSlides = [...releaseSlides];
    const [moved] = nextSlides.splice(idx, 1);
    nextSlides.splice(targetIdx, 0, moved);
    setReleaseSlides(nextSlides);
    setActiveReleaseIndex(targetIdx);
  };

  const handleAutoFillReleaseCarousel = () => {
    const releasePool = feedArticles.filter(
      (a) => a.category.toLowerCase() === "releases" && !doneSet.has(a.id)
    );
    const fallbackPool =
      releasePool.length > 0
        ? releasePool
        : feedArticles.filter((a) => !doneSet.has(a.id));
    const picked = fallbackPool.slice(0, 5);
    if (picked.length === 0) return;
    const slides = picked.map((item) =>
      toReleaseSlide(buildDraftFromArticle(item), item)
    );
    setReleaseSlides(slides);
    setActiveReleaseIndex(0);
    setSelectedId(picked[0].id);
    setDraft((prev) => ({
      ...applyReleaseSlideToDraft(prev, slides[0]),
      template: "release",
    }));
  };

  const handleBuildReleaseCarouselCaption = () => {
    const lines = releaseSlides.map((s, i) => {
      const cleanLead = s.releaseLead
        .replace(/\*\*/g, "")
        .replace(/\*/g, "")
        .trim();
      const tags = parseIgTagList(s.igTag)
        .map((u) => `@${u}`)
        .join(" ");
      return `${i + 1}. ${cleanLead || s.title}${tags ? ` (${tags})` : ""}`;
    });
    const caption = [
      `🔥 NAWRELEASE! Minggu Ini (${releaseSlides.length} Rilisan Pilihan):`,
      "",
      ...lines,
      "",
      "Geser untuk cek rilisan lengkapnya & baca ulasan selengkapnya di nawaknow.com!",
      "",
      "#Nawaknow #NawRELEASE #RilisanTerbaru #MusikIndonesia #NewMusic",
    ].join("\n");
    setDraft((prev) => ({ ...prev, caption }));
  };

  const handleSelectArticle = (item: MusicFeedItem) => {
    setSelectedId(item.id);
    const nextDraft = buildDraftFromArticle(item);
    setDraft(nextDraft);
    setReleaseSlides((prev) =>
      prev.map((slide, idx) =>
        idx === activeReleaseIndex ? toReleaseSlide(nextDraft, item) : slide
      )
    );
    setPalette(suggestPresetForCategory(item.category));
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "imageUrl" | "secondaryImageUrl"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraft((prev) => ({
          ...prev,
          [field]: reader.result as string,
          ...(field === "imageUrl" && !prev.secondaryImageUrl
            ? { secondaryImageUrl: reader.result as string }
            : {}),
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoFileUrl.startsWith("blob:")) URL.revokeObjectURL(videoFileUrl);
    const url = URL.createObjectURL(file);
    setVideoFileUrl(url);
    setVideoFileName(file.name);
    setVideoFetchError("");
  };

  const fetchVideoFromUrl = async (targetUrl: string) => {
    const trimmed = targetUrl.trim();
    if (!trimmed) return;
    setVideoSourceUrl(trimmed);
    setFetchingVideo(true);
    setVideoFetchError("");
    try {
      const res = await fetch("/api/studio/fetch-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: trimmed,
          ...(videoStartTime.trim() ? { startTime: videoStartTime.trim() } : {}),
          ...(videoEndTime.trim() ? { endTime: videoEndTime.trim() } : {}),
        }),
      });
      const data = (await res.json()) as {
        videoUrl?: string;
        uploaderHandle?: string;
        title?: string;
        error?: string;
      };
      if (!res.ok || !data.videoUrl) {
        setVideoFetchError(data.error || "Gagal download video dari link.");
        return;
      }
      if (videoFileUrl.startsWith("blob:")) URL.revokeObjectURL(videoFileUrl);
      setVideoFileUrl(data.videoUrl);
      setVideoFileName(data.title || "Video siap diedit");
      const formattedHook = (data.title || "")
        .replace(/#\S+/g, "")
        .replace(/[“”"']/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase()
        .slice(0, 72);
      const cleanVideoTitle = (data.title || "").replace(/\s+/g, " ").trim();
      const creditLine = data.uploaderHandle
        ? `🎥 Credit: ${data.uploaderHandle}`
        : "";
      const autoReelsCaption =
        cleanVideoTitle || creditLine
          ? [
              cleanVideoTitle || draft.reelsHook,
              "",
              ...(creditLine ? [creditLine] : []),
              "Follow @nawaknow buat update musik & panggung lokal terbaru! 🎶",
              "",
              "#Nawaknow #MusikIndonesia #ReelsMusik #KonserIndonesia #IndieIndonesia",
            ].join("\n")
          : "";
      setDraft((prev) => ({
        ...prev,
        ...(formattedHook ? { reelsHook: formattedHook } : {}),
        ...(data.uploaderHandle
          ? { videoCredit: `Video: ${data.uploaderHandle}` }
          : {}),
        ...(autoReelsCaption ? { caption: autoReelsCaption } : {}),
      }));
    } catch {
      setVideoFetchError("Gagal menghubungi server studio.");
    } finally {
      setFetchingVideo(false);
    }
  };

  const handleFetchVideoByUrl = async () => {
    await fetchVideoFromUrl(videoSourceUrl);
  };

  const handleSearchShorts = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? shortsQuery).trim();
    if (!q) return;
    if (overrideQuery !== undefined) setShortsQuery(overrideQuery);
    setSearchingShorts(true);
    setShortsSearchError("");
    try {
      const res = await fetch(
        `/api/studio/search-shorts?q=${encodeURIComponent(q)}`
      );
      const data = (await res.json()) as {
        items?: ShortSearchItem[];
        error?: string;
      };
      if (!res.ok || !data.items) {
        setShortsSearchError(data.error || "Gagal mencari YouTube Shorts.");
        return;
      }
      setShortsResults(data.items);
    } catch {
      setShortsSearchError("Gagal menghubungi server studio.");
    } finally {
      setSearchingShorts(false);
    }
  };

  const markArticleDone = (id: string) => {
    if (!id) return;
    setDoneIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem("nawa-studio-done-ids", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleArticleDone = (id: string) => {
    if (!id) return;
    setDoneIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem("nawa-studio-done-ids", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleGenerateAiCopy = async () => {
    const activeArticle = feedArticles.find((a) => a.id === selectedId);
    setGeneratingAi(true);
    setAiError("");
    try {
      const useVideoContext =
        draft.template === "reels" &&
        Boolean(videoFileUrl) &&
        Boolean(videoFileName || draft.reelsHook);
      const res = await fetch("/api/studio/ai-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: useVideoContext
            ? videoFileName || draft.reelsHook
            : activeArticle?.title || draft.coverHeadline,
          excerpt: useVideoContext
            ? `${draft.reelsHook} ${draft.videoCredit}`.trim()
            : activeArticle?.excerpt || draft.bottomText,
          body: useVideoContext
            ? [draft.reelsHook, draft.videoCredit].filter(Boolean)
            : activeArticle?.body || [draft.bulletsText, draft.bottomText],
          category: draft.category,
          source: draft.sourceLabel,
          ...(aiApiKey.trim() ? { apiKey: aiApiKey.trim() } : {}),
        }),
      });
      const data = (await res.json()) as {
        coverHeadline?: string;
        bulletsText?: string;
        bottomText?: string;
        releaseLead?: string;
        reelsHooks?: string[];
        caption?: string;
        error?: string;
      };
      if (!res.ok) {
        setAiError(data.error || "Gagal generate copy AI.");
        if (res.status === 400) setShowAiKeyInput(true);
        return;
      }
      if (data.reelsHooks && data.reelsHooks.length > 0) {
        setAiHookOptions(data.reelsHooks);
      }
      setDraft((prev) => ({
        ...prev,
        ...(data.coverHeadline ? { coverHeadline: data.coverHeadline } : {}),
        ...(data.bulletsText ? { bulletsText: data.bulletsText } : {}),
        ...(data.bottomText ? { bottomText: data.bottomText } : {}),
        ...(data.releaseLead ? { releaseLead: data.releaseLead } : {}),
        ...(data.reelsHooks?.[0] ? { reelsHook: data.reelsHooks[0] } : {}),
        ...(data.caption ? { caption: data.caption } : {}),
      }));
    } catch {
      setAiError("Gagal menghubungi server AI Studio.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleDownloadCarouselAll = () => {
    const slug = (draft.coverHeadline || "nawaknow")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 36);
    if (slide1Ref.current) {
      downloadCanvasPng(slide1Ref.current, `${slug}-slide-1.png`);
    }
    if (slide2Ref.current) {
      downloadCanvasPng(slide2Ref.current, `${slug}-slide-2.png`);
    }
    markArticleDone(selectedId);
  };

  const handleDownloadReelsTransparentPng = async () => {
    const offscreen = document.createElement("canvas");
    await renderReelsCanvas(offscreen, draft, palette, { transparent: true });
    const slug = (draft.reelsHook || "nawaknow-reels")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 36);
    downloadCanvasPng(offscreen, `${slug}-hook-overlay.png`);
    markArticleDone(selectedId);
  };

  const handleRefreshFeed = async () => {
    setRefreshingFeed(true);
    try {
      const res = await fetch("/api/studio/articles", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { articles?: MusicFeedItem[] };
      if (data.articles && data.articles.length > 0) {
        setFeedArticles(data.articles);
      }
    } finally {
      setRefreshingFeed(false);
    }
  };

  const canvasToPngBlob = (canvas: HTMLCanvasElement) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));

  const canvasToJpegBlob = (canvas: HTMLCanvasElement) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92)
    );

  const renderReelsVideoBlob = async (): Promise<{
    blob: Blob;
    ext: string;
  } | null> => {
    if (!videoFileUrl) return null;
    setRenderProgress(10);
    // Try fast server-side ffmpeg MP4 render first
    const hookCanvas = document.createElement("canvas");
    await renderReelsCanvas(hookCanvas, draft, palette, {
      transparent: true,
      showHook: true,
      showWatermark: false,
    });
    const hookBlob = await canvasToPngBlob(hookCanvas);

    let watermarkBlob: Blob | null = null;
    if (draft.videoCredit.trim()) {
      const wmCanvas = document.createElement("canvas");
      await renderReelsCanvas(wmCanvas, draft, palette, {
        transparent: true,
        showHook: false,
        showWatermark: true,
      });
      watermarkBlob = await canvasToPngBlob(wmCanvas);
    }

    if (hookBlob) {
      setRenderProgress(35);
      const form = new FormData();
      form.append("hookPng", hookBlob, "hook.png");
      if (watermarkBlob) {
        form.append("watermarkPng", watermarkBlob, "watermark.png");
      }
      form.append("hookSeconds", String(hookSeconds));

      const idMatch = videoFileUrl.match(/[?&]id=([a-z0-9-]+)/i);
      if (idMatch?.[1]) {
        form.append("videoId", idMatch[1]);
      } else {
        const vidRes = await fetch(videoFileUrl);
        const vidBlob = await vidRes.blob();
        form.append("video", vidBlob, "input.mp4");
      }

      setRenderProgress(65);
      const exportRes = await fetch("/api/studio/export-video", {
        method: "POST",
        body: form,
      });

      if (exportRes.ok) {
        setRenderProgress(95);
        const mp4Blob = await exportRes.blob();
        return { blob: mp4Blob, ext: "mp4" };
      }
    }

    // Fallback to browser MediaRecorder if ffmpeg route is unavailable
    return exportVideoWithHook(
      videoFileUrl,
      draft,
      palette,
      hookSeconds,
      (pct) => setRenderProgress(pct)
    );
  };

  const handleExportVideo = async () => {
    if (!videoFileUrl) return;
    try {
      const rendered = await renderReelsVideoBlob();
      if (!rendered) return;
      const url = URL.createObjectURL(rendered.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nawaknow-reels-hook.${rendered.ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      markArticleDone(selectedId);
    } catch (err) {
      console.error("[studio] video export failed:", err);
      alert("Gagal render video. Pastikan format video didukung browser (MP4/WebM).");
    } finally {
      setRenderProgress(null);
    }
  };

  const handlePostToInstagram = async () => {
    if (postingIg) return;
    setPostingIg(true);
    setIgPostResult(null);

    try {
      let body: Record<string, unknown>;

      if (draft.template === "carousel") {
        if (!slide1Ref.current || !slide2Ref.current) {
          throw new Error("Canvas carousel belum siap.");
        }
        setIgPostStatus("Mengupload slide 1 & 2...");
        const [b1, b2] = await Promise.all([
          canvasToJpegBlob(slide1Ref.current),
          canvasToJpegBlob(slide2Ref.current),
        ]);
        if (!b1 || !b2) throw new Error("Gagal merender slide carousel.");

        const ts = Date.now();
        const [u1, u2] = await Promise.all([
          upload(`ig-studio/${ts}-slide-1.jpg`, b1, {
            access: "public",
            handleUploadUrl: "/api/social/upload",
          }),
          upload(`ig-studio/${ts}-slide-2.jpg`, b2, {
            access: "public",
            handleUploadUrl: "/api/social/upload",
          }),
        ]);
        body = {
          type: "carousel",
          imageUrls: [u1.url, u2.url],
          caption: draft.caption,
        };
      } else if (draft.template === "release") {
        if (releaseSlides.length <= 1) {
          if (!releaseRef.current) {
            throw new Error("Canvas release belum siap.");
          }
          setIgPostStatus("Mengupload cover release...");
          const blob = await canvasToJpegBlob(releaseRef.current);
          if (!blob) throw new Error("Gagal merender gambar release.");

          const uploaded = await upload(
            `ig-studio/${Date.now()}-release.jpg`,
            blob,
            {
              access: "public",
              handleUploadUrl: "/api/social/upload",
            }
          );
          const singleTags = parseIgTagList(releaseSlides[0]?.igTag);
          body = {
            type: "image",
            imageUrl: uploaded.url,
            caption: draft.caption,
            ...(singleTags.length > 0 ? { userTags: singleTags } : {}),
          };
        } else {
          const ts = Date.now();
          const uploadedUrls: string[] = [];
          for (let i = 0; i < releaseSlides.length; i++) {
            setIgPostStatus(
              `Merender & upload slide ${i + 1}/${releaseSlides.length}...`
            );
            const slideCanvas = document.createElement("canvas");
            await renderReleaseSlide(
              slideCanvas,
              applyReleaseSlideToDraft(draft, releaseSlides[i]),
              palette
            );
            const blob = await canvasToJpegBlob(slideCanvas);
            if (!blob) {
              throw new Error(`Gagal merender slide ${i + 1}.`);
            }
            const uploaded = await upload(
              `ig-studio/${ts}-release-${i + 1}.jpg`,
              blob,
              {
                access: "public",
                handleUploadUrl: "/api/social/upload",
              }
            );
            uploadedUrls.push(uploaded.url);
          }
          const slideTags = releaseSlides.map((s) => parseIgTagList(s.igTag));
          body = {
            type: "carousel",
            imageUrls: uploadedUrls,
            caption: draft.caption,
            ...(slideTags.some((t) => t.length > 0) ? { slideTags } : {}),
          };
        }
      } else {
        if (!videoFileUrl) {
          throw new Error("Pilih atau import video terlebih dahulu untuk Reels.");
        }
        setIgPostStatus("Merender video Reels...");
        const rendered = await renderReelsVideoBlob();
        setRenderProgress(null);
        if (!rendered) throw new Error("Gagal merender video Reels.");

        setIgPostStatus("Mengupload video Reels...");
        const uploaded = await upload(
          `ig-studio/${Date.now()}-reels.${rendered.ext}`,
          rendered.blob,
          {
            access: "public",
            handleUploadUrl: "/api/social/upload",
          }
        );
        body = {
          type: "reel",
          videoUrl: uploaded.url,
          caption: draft.caption,
        };
      }

      setIgPostStatus(
        alsoPostToFacebook
          ? "Mempublikasikan ke IG & FB Page..."
          : "Mempublikasikan ke @nawaknow..."
      );
      const res = await fetch("/api/social/instagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, alsoPostToFacebook }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        mediaId?: string;
        fbOk?: boolean;
        fbPostId?: string;
        fbError?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal mempublikasikan ke Instagram.");
      }

      if (draft.template === "release" && releaseSlides.length > 1) {
        releaseSlides.forEach((s) => {
          if (s.articleId) markArticleDone(s.articleId);
        });
      } else {
        markArticleDone(selectedId);
      }
      const igLabel = `@nawaknow (ID: ${data.mediaId || "-"})`;
      let successMessage = `Berhasil tayang di ${igLabel}!`;
      if (alsoPostToFacebook) {
        if (data.fbOk) {
          successMessage = `Berhasil tayang di ${igLabel} & FB Page (ID: ${data.fbPostId || "-"})!`;
        } else {
          successMessage = `Tayang di ${igLabel}, tapi FB Page gagal: ${data.fbError || "cek FB_PAGE_ID / permission pages_manage_posts."}`;
        }
      }
      setIgPostResult({
        ok: true,
        message: successMessage,
      });
    } catch (err) {
      setIgPostResult({
        ok: false,
        message:
          err instanceof Error ? err.message : "Gagal posting ke Instagram.",
      });
    } finally {
      setPostingIg(false);
      setIgPostStatus("");
      setRenderProgress(null);
    }
  };

  const handleCopyCaption = async () => {
    await navigator.clipboard.writeText(draft.caption);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#0C0F0A] text-[#F7FFF7]">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0C0F0A]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-medium text-[#F7FFF7]/80 transition hover:border-white/30 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Web
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading text-base font-bold tracking-tight">
                  Nawaknow Studio
                </span>
                <span className="rounded bg-[#B9F005] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0C0F0A]">
                  Auto
                </span>
              </div>
              <p className="text-xs text-[#F7FFF7]/55">
                Pilih artikel → ganti warna palet → langsung export PNG / Reels
              </p>
            </div>
          </div>

          {/* Template Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] p-1">
            {TEMPLATE_OPTIONS.map((tpl) => {
              const active = draft.template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, template: tpl.id }))
                  }
                  className={`rounded-md px-3 py-1.5 text-left transition ${
                    active
                      ? "bg-[#B9F005] text-[#0C0F0A]"
                      : "text-[#F7FFF7]/75 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <div className="text-xs font-semibold leading-tight">
                    {tpl.label}
                  </div>
                  <div
                    className={`text-[10px] ${
                      active ? "text-[#0C0F0A]/75" : "text-[#F7FFF7]/45"
                    }`}
                  >
                    {tpl.size}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Article Picker + Palette + Copy Editor */}
        <section className="space-y-5 lg:col-span-5">
          {/* 1. Article Feed Picker */}
          <div className="rounded-xl border border-white/10 bg-[#141711] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B9F005]">
                <Sparkles className="h-3.5 w-3.5" />
                1. Sumber Artikel ({filteredArticles.length})
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Tarik artikel terbaru dari Sheet & RSS"
                  disabled={refreshingFeed}
                  onClick={() => void handleRefreshFeed()}
                  className="mr-1 inline-flex items-center gap-1 rounded border border-white/15 px-1.5 py-0.5 text-[10px] font-medium text-white/75 transition hover:border-[#B9F005] hover:text-white disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${refreshingFeed ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
                {["All", "News", "Releases", "Gigs"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                      categoryFilter === cat
                        ? "bg-white/15 text-white"
                        : "text-white/50 hover:text-white/80"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#0C0F0A] p-0.5">
                {(
                  [
                    { id: "pending", label: "Belum Dibuat" },
                    { id: "all", label: "Semua" },
                    { id: "done", label: "Done" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded px-2 py-0.5 text-[10px] font-medium transition ${
                      statusFilter === tab.id
                        ? "bg-[#B9F005] text-[#0C0F0A]"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-white/45">
                {doneIds.length} selesai
              </span>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-white/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul berita, artis, atau gigs..."
                className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-white/40 focus:border-[#B9F005] focus:outline-none"
              />
            </div>

            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {filteredArticles.map((item) => {
                const isSelected = item.id === selectedId;
                const isDone = doneSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex w-full items-start gap-2 rounded-lg border p-2 transition ${
                      isSelected
                        ? "border-[#B9F005]/70 bg-[#B9F005]/10"
                        : "border-white/5 bg-[#0C0F0A]/60 hover:border-white/20"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectArticle(item)}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                    >
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt=""
                          className="h-11 w-14 shrink-0 rounded object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded bg-white/5 text-[10px] text-white/30">
                          No Img
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/80">
                            {item.category}
                          </span>
                          {isDone && (
                            <span className="rounded bg-[#B9F005]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#B9F005]">
                              Done
                            </span>
                          )}
                          <span className="truncate text-[10px] text-white/45">
                            {item.source}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs font-medium leading-snug text-white">
                          {item.title}
                        </p>
                      </div>
                    </button>
                    <div className="mt-1 flex shrink-0 items-center gap-1">
                      {draft.template === "release" && (
                        <button
                          type="button"
                          disabled={releaseSlides.length >= 10}
                          title="Tambahkan sebagai slide baru di carousel NAWRELEASE!"
                          onClick={() => handleAddArticleToReleaseCarousel(item)}
                          className="inline-flex h-6 items-center gap-0.5 rounded border border-[#FF8E72]/50 bg-[#FF8E72]/10 px-1.5 text-[10px] font-semibold text-[#FF8E72] transition hover:bg-[#FF8E72] hover:text-[#0C0F0A] disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                          Slide
                        </button>
                      )}
                      <button
                        type="button"
                        title={isDone ? "Tandai belum dibuat" : "Tandai Done"}
                        onClick={() => toggleArticleDone(item.id)}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border transition ${
                          isDone
                            ? "border-[#B9F005] bg-[#B9F005] text-[#0C0F0A]"
                            : "border-white/15 text-white/40 hover:border-white/40 hover:text-white"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Nawaknow Brand Color Palette Switcher */}
          <div className="rounded-xl border border-white/10 bg-[#141711] p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B9F005]">
              <Palette className="h-3.5 w-3.5" />
              2. Palet Warna Slide
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PALETTE_PRESETS.map((preset) => {
                const active = palette.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPalette(preset)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                      active
                        ? "border-[#B9F005] bg-[#B9F005]/10 text-white"
                        : "border-white/10 bg-[#0C0F0A] text-white/75 hover:border-white/25"
                    }`}
                  >
                    <span className="flex shrink-0 -space-x-1">
                      <span
                        className="h-4 w-4 rounded-full border border-white/25"
                        style={{ backgroundColor: preset.primaryBg }}
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-white/25"
                        style={{ backgroundColor: preset.slide2BodyBg }}
                      />
                    </span>
                    <span className="truncate font-medium">{preset.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Brand Swatch Overrides */}
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
              <div>
                <p className="mb-1.5 text-[11px] text-white/55">
                  Warna Pita / Bar Utama
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {NAWA_COLORS.map((c) => (
                    <button
                      key={`primary-${c.id}`}
                      type="button"
                      title={c.name}
                      onClick={() =>
                        setPalette((prev) => ({
                          ...prev,
                          id: "custom",
                          primaryBg: c.hex,
                          primaryText: c.contrastText,
                          slide2HeaderBg: c.hex,
                          slide2HeaderText: c.contrastText,
                          reelsBoxBg: c.hex,
                          reelsBoxText: c.contrastText,
                        }))
                      }
                      className={`h-6 w-6 rounded-full border transition ${
                        palette.primaryBg === c.hex
                          ? "scale-110 border-white ring-2 ring-[#B9F005]"
                          : "border-white/25 hover:scale-105"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] text-white/55">
                  Background Slide 2
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {NAWA_COLORS.slice(0, 4).map((c) => (
                    <button
                      key={`s2-${c.id}`}
                      type="button"
                      title={c.name}
                      onClick={() =>
                        setPalette((prev) => ({
                          ...prev,
                          id: "custom",
                          slide2BodyBg: c.hex,
                          slide2BodyText: c.contrastText,
                        }))
                      }
                      className={`h-6 w-6 rounded-full border transition ${
                        palette.slide2BodyBg === c.hex
                          ? "scale-110 border-white ring-2 ring-[#B9F005]"
                          : "border-white/25 hover:scale-105"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Content & Media Upload */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#141711] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B9F005]">
                <Layers className="h-3.5 w-3.5" />
                3. Konten & Foto
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAiKeyInput((v) => !v)}
                  className="rounded border border-white/15 px-2 py-1 text-[10px] font-medium text-white/70 transition hover:border-white/35 hover:text-white"
                >
                  {aiApiKey.trim() ? "AI Key ✓" : "AI Key"}
                </button>
                <button
                  type="button"
                  disabled={generatingAi}
                  onClick={() => void handleGenerateAiCopy()}
                  className="inline-flex items-center gap-1 rounded bg-[#B9F005] px-2.5 py-1 text-[11px] font-bold text-[#0C0F0A] transition hover:bg-[#B9F005]/90 disabled:opacity-50"
                >
                  {generatingAi ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3 w-3" />
                      AI Rewrite Hook & Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            {showAiKeyInput && (
              <div className="rounded-lg border border-white/10 bg-[#0C0F0A] p-2.5">
                <label className="mb-1 block text-[10px] text-white/60">
                  API Key (Gemini AIza... / Groq gsk_... / Clario) — disimpan di browser
                </label>
                <input
                  type="password"
                  value={aiApiKey}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAiApiKey(val);
                    try {
                      localStorage.setItem("nawa-studio-ai-key", val);
                    } catch {
                      // ignore
                    }
                  }}
                  placeholder="Tempel API key di sini (opsional jika sudah di .env.local)"
                  className="w-full rounded border border-white/15 bg-[#141711] px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-[#B9F005] focus:outline-none"
                />
              </div>
            )}

            {aiError && (
              <p className="text-[11px] text-[#FF8E72]">{aiError}</p>
            )}

            {/* Image Uploaders */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#0C0F0A] px-3 py-2 text-xs text-white/80 transition hover:border-[#B9F005]">
                <ImagePlus className="h-4 w-4 text-[#B9F005]" />
                <span>Upload Foto Utama</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e, "imageUrl")}
                />
              </label>

              {draft.template === "carousel" && (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#0C0F0A] px-3 py-2 text-xs text-white/80 transition hover:border-[#B9F005]">
                  <ImagePlus className="h-4 w-4 text-[#FF8E72]" />
                  <span>Foto Slide 2 (Opsional)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, "secondaryImageUrl")}
                  />
                </label>
              )}
            </div>

            {/* Photo Framing Controls */}
            <div className="grid grid-cols-3 gap-3 rounded-lg border border-white/10 bg-[#0C0F0A]/70 p-2.5">
              <div>
                <div className="mb-1 flex justify-between text-[10px] text-white/55">
                  <span>Geser X</span>
                  <span>{Math.round(draft.photoX * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={draft.photoX}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, photoX: Number(e.target.value) }))
                  }
                  className="w-full accent-[#B9F005]"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[10px] text-white/55">
                  <span>Geser Y</span>
                  <span>{Math.round(draft.photoY * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={draft.photoY}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, photoY: Number(e.target.value) }))
                  }
                  className="w-full accent-[#B9F005]"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[10px] text-white/55">
                  <span>Zoom</span>
                  <span>{draft.photoZoom.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2}
                  step={0.05}
                  value={draft.photoZoom}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      photoZoom: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#B9F005]"
                />
              </div>
            </div>

            {/* Text Position & Size Controls */}
            <div className="space-y-2 rounded-lg border border-white/10 bg-[#0C0F0A]/70 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
                  Posisi &amp; Ukuran Teks
                </span>
                {(draft.textOffsetX !== 0 ||
                  draft.textOffsetY !== 0 ||
                  draft.textSizeScale !== 1) && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        textOffsetX: 0,
                        textOffsetY: 0,
                        textSizeScale: 1,
                      }))
                    }
                    className="text-[10px] font-medium text-[#B9F005] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <div className="mb-1 flex justify-between text-[10px] text-white/55">
                    <span>Teks X</span>
                    <span>{draft.textOffsetX}px</span>
                  </div>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={4}
                    value={draft.textOffsetX}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        textOffsetX: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#B9F005]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[10px] text-white/55">
                    <span>Teks Y</span>
                    <span>{draft.textOffsetY}px</span>
                  </div>
                  <input
                    type="range"
                    min={-240}
                    max={240}
                    step={4}
                    value={draft.textOffsetY}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        textOffsetY: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#B9F005]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[10px] text-white/55">
                    <span>Ukuran</span>
                    <span>{Math.round(draft.textSizeScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.05}
                    value={draft.textSizeScale}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        textSizeScale: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#B9F005]"
                  />
                </div>
              </div>
            </div>

            {draft.template === "carousel" && (
              <>
                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Headline Slide 1
                  </label>
                  <textarea
                    rows={2}
                    value={draft.coverHeadline}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, coverHeadline: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Subjudul Slide 2
                  </label>
                  <input
                    type="text"
                    value={draft.detailSubheading}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        detailSubheading: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-1.5 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Poin Bullet Slide 2 (1 baris = 1 poin)
                  </label>
                  <textarea
                    rows={4}
                    value={draft.bulletsText}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, bulletsText: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Paragraf Bawah Slide 2
                  </label>
                  <textarea
                    rows={2}
                    value={draft.bottomText}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, bottomText: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                  />
                </div>
              </>
            )}

            {draft.template === "release" && (
              <>
                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Teks Lead Rilisan (Switzer)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.releaseLead}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, releaseLead: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                  />
                  <p className="mt-1 text-[10px] text-white/45">
                    Format: <code className="text-white/70">**Nama Artis**</code> untuk bold,{" "}
                    <code className="text-white/70">*“Judul Lagu”*</code> untuk miring bold.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Tag Akun IG Artis Slide {activeReleaseIndex + 1} (Opsional)
                  </label>
                  <input
                    type="text"
                    value={releaseSlides[activeReleaseIndex]?.igTag || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setReleaseSlides((prev) =>
                        prev.map((slide, idx) =>
                          idx === activeReleaseIndex
                            ? { ...slide, igTag: val }
                            : slide
                        )
                      );
                    }}
                    placeholder="Contoh: @realityclub, @hindia (pisah koma jika lebih dari 1)"
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-[#B9F005] focus:outline-none"
                  />
                  <p className="mt-1 text-[10px] text-white/45">
                    Akun IG akan otomatis di-tag di foto slide ini (pastikan username IG publik & valid).
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Blurb Footer NAWRELEASE!
                  </label>
                  <textarea
                    rows={3}
                    value={draft.releaseBlurb}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, releaseBlurb: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                  />
                </div>
              </>
            )}

            {draft.template === "reels" && (
              <>
                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Teks Hook 3 Detik Pertama (Otomatis UPPERCASE)
                  </label>
                  <textarea
                    rows={2}
                    value={draft.reelsHook}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, reelsHook: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-2 text-xs font-bold uppercase text-white focus:border-[#B9F005] focus:outline-none"
                  />
                  {aiHookOptions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {aiHookOptions.map((hook, idx) => (
                        <button
                          key={`ai-hook-${idx}`}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({ ...p, reelsHook: hook }))
                          }
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase transition ${
                            draft.reelsHook === hook
                              ? "border-[#B9F005] bg-[#B9F005]/15 text-[#B9F005]"
                              : "border-white/10 bg-[#0C0F0A] text-white/70 hover:border-white/30 hover:text-white"
                          }`}
                        >
                          {hook}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    Watermark Credit Uploader (Otomatis terisi dari link)
                  </label>
                  <input
                    type="text"
                    value={draft.videoCredit}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, videoCredit: e.target.value }))
                    }
                    placeholder="Contoh: Video: @username"
                    className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-[#B9F005] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-white/50">Posisi:</span>
                    {(
                      [
                        { id: "top-left", label: "Kiri Atas" },
                        { id: "top-right", label: "Kanan Atas" },
                        { id: "bottom-left", label: "Kiri Bawah" },
                        { id: "bottom-right", label: "Kanan Bawah" },
                      ] as { id: WatermarkCorner; label: string }[]
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({ ...p, watermarkCorner: pos.id }))
                        }
                        className={`rounded border px-2 py-0.5 text-[10px] font-medium transition ${
                          draft.watermarkCorner === pos.id
                            ? "border-[#B9F005] bg-[#B9F005]/15 text-[#B9F005]"
                            : "border-white/10 bg-[#0C0F0A] text-white/60 hover:text-white"
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0C0F0A] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-white">
                      <Film className="h-3.5 w-3.5 text-[#B9F005]" />
                      Sumber Video (Link YT Shorts / TikTok)
                    </span>
                    <select
                      value={hookSeconds}
                      onChange={(e) => {
                        setHookSeconds(Number(e.target.value));
                        setPreviewShowHook(true);
                      }}
                      className="rounded border border-white/15 bg-[#141711] px-2 py-0.5 text-[11px] text-white"
                    >
                      <option value={3}>Tampil 3 detik pertama</option>
                      <option value={5}>Tampil 5 detik pertama</option>
                      <option value={999}>Sepanjang video</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-white/40" />
                      <input
                        type="url"
                        value={videoSourceUrl}
                        onChange={(e) => setVideoSourceUrl(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleFetchVideoByUrl();
                          }
                        }}
                        placeholder="Tempel link YT Shorts, MV, atau TikTok..."
                        className="w-full rounded-md border border-white/15 bg-[#141711] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-white/35 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={fetchingVideo || !videoSourceUrl.trim()}
                      onClick={() => void handleFetchVideoByUrl()}
                      className="h-8 shrink-0 bg-[#B9F005] px-3 text-xs font-bold text-[#0C0F0A] hover:bg-[#B9F005]/90 disabled:opacity-50"
                    >
                      {fetchingVideo ? (
                        <>
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          Ambil...
                        </>
                      ) : (
                        "Ambil Video"
                      )}
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[10px] text-white/50">
                        Potong Mulai (Opsional, misal 00:30)
                      </label>
                      <input
                        type="text"
                        value={videoStartTime}
                        onChange={(e) => setVideoStartTime(e.target.value)}
                        placeholder="00:30"
                        className="w-full rounded-md border border-white/10 bg-[#141711] px-2.5 py-1 text-xs text-white placeholder:text-white/30 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-white/50">
                        Potong Selesai (Opsional, misal 01:00)
                      </label>
                      <input
                        type="text"
                        value={videoEndTime}
                        onChange={(e) => setVideoEndTime(e.target.value)}
                        placeholder="01:00"
                        className="w-full rounded-md border border-white/10 bg-[#141711] px-2.5 py-1 text-xs text-white placeholder:text-white/30 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                  </div>

                  {videoFetchError && (
                    <p className="text-[11px] text-[#FF8E72]">
                      {videoFetchError}
                    </p>
                  )}

                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-white/20 py-2 text-xs text-white/75 hover:border-[#B9F005]">
                    <Upload className="h-3.5 w-3.5" />
                    <span className="truncate px-2">
                      {videoFileName
                        ? `Terpilih: ${videoFileName}`
                        : "Atau pilih file .mp4 / .mov / .webm manual"}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={handleVideoUpload}
                    />
                  </label>
                </div>

                {/* Viral YouTube Shorts Finder */}
                <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0C0F0A] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-white">
                      <Flame className="h-3.5 w-3.5 text-[#FF8E72]" />
                      Cari Video Viral Shorts (YouTube)
                    </span>
                    <span className="text-[10px] text-white/45">
                      30 hari terakhir • Urut views
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {SHORTS_PRESET_QUERIES.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={searchingShorts}
                        onClick={() => void handleSearchShorts(preset.query)}
                        className="rounded-md border border-white/10 bg-[#141711] px-2 py-1 text-[11px] text-white/80 transition hover:border-[#B9F005] hover:text-white disabled:opacity-50"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-white/40" />
                      <input
                        type="text"
                        value={shortsQuery}
                        onChange={(e) => setShortsQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleSearchShorts();
                          }
                        }}
                        placeholder="Cari artis, konser, atau topik musik..."
                        className="w-full rounded-md border border-white/15 bg-[#141711] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-white/35 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={searchingShorts || !shortsQuery.trim()}
                      onClick={() => void handleSearchShorts()}
                      className="h-8 shrink-0 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-50"
                    >
                      {searchingShorts ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        "Cari Shorts"
                      )}
                    </Button>
                  </div>

                  {shortsSearchError && (
                    <p className="text-[11px] text-[#FF8E72]">
                      {shortsSearchError}
                    </p>
                  )}

                  {shortsResults.length > 0 && (
                    <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                      {shortsResults.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2.5 rounded-md border border-white/10 bg-[#141711] p-2"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.thumbnail}
                            alt=""
                            className="h-14 w-10 shrink-0 rounded object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-[11px] font-medium leading-snug text-white">
                              {item.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-white/50">
                              <span className="truncate max-w-[110px]">
                                {item.uploader}
                              </span>
                              <span>•</span>
                              <span className="text-[#B9F005]">
                                {formatCompactViews(item.viewCount)}
                              </span>
                              <span>•</span>
                              <span>{formatDuration(item.duration)}</span>
                            </div>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            disabled={fetchingVideo}
                            onClick={() => void fetchVideoFromUrl(item.url)}
                            className="h-7 shrink-0 bg-[#B9F005] px-2.5 text-[11px] font-bold text-[#0C0F0A] hover:bg-[#B9F005]/90 disabled:opacity-50"
                          >
                            Pakai
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Live Preview + Export + Caption */}
        <section className="space-y-5 lg:col-span-7">
          <div className="rounded-xl border border-white/10 bg-[#141711] p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-sm font-bold text-white">
                  Live Preview (Resolusi Asli Siap Upload)
                </h2>
                <p className="text-xs text-white/50">
                  {draft.template === "reels"
                    ? "Format 9:16 (1080×1920) — IG Reels / TikTok / Shorts"
                    : "Format 4:5 (1080×1350) — Instagram Feed / Carousel"}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white/85 transition hover:border-white/30">
                  <input
                    type="checkbox"
                    checked={alsoPostToFacebook}
                    disabled={postingIg}
                    onChange={(e) => setAlsoPostToFacebook(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#FF8E72]"
                  />
                  <span>+ FB Page</span>
                </label>
                {draft.template === "carousel" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        slide1Ref.current &&
                        downloadCanvasPng(slide1Ref.current, "nawaknow-slide-1.png")
                      }
                      className="border-white/15 bg-transparent text-xs text-white hover:bg-white/10"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Slide 1
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        slide2Ref.current &&
                        downloadCanvasPng(slide2Ref.current, "nawaknow-slide-2.png")
                      }
                      className="border-white/15 bg-transparent text-xs text-white hover:bg-white/10"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Slide 2
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleDownloadCarouselAll}
                      className="bg-[#B9F005] text-xs font-bold text-[#0C0F0A] hover:bg-[#B9F005]/90"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Download Semua
                    </Button>
                    <Button
                      size="sm"
                      disabled={postingIg}
                      onClick={handlePostToInstagram}
                      className="bg-[#FF8E72] text-xs font-bold text-[#0C0F0A] hover:bg-[#FF8E72]/90"
                    >
                      {postingIg ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      {postingIg ? igPostStatus || "Posting..." : "Post ke @nawaknow"}
                    </Button>
                  </>
                )}

                {draft.template === "release" && (
                  <>
                    <Button
                      size="sm"
                      onClick={async () => {
                        if (releaseSlides.length <= 1) {
                          if (releaseRef.current) {
                            downloadCanvasPng(
                              releaseRef.current,
                              "nawaknow-release.png"
                            );
                            markArticleDone(selectedId);
                          }
                          return;
                        }
                        for (let i = 0; i < releaseSlides.length; i++) {
                          const c = document.createElement("canvas");
                          await renderReleaseSlide(
                            c,
                            applyReleaseSlideToDraft(draft, releaseSlides[i]),
                            palette
                          );
                          downloadCanvasPng(c, `nawaknow-release-${i + 1}.png`);
                          if (releaseSlides[i].articleId) {
                            markArticleDone(releaseSlides[i].articleId!);
                          }
                          await new Promise((r) => setTimeout(r, 150));
                        }
                      }}
                      className="bg-[#B9F005] text-xs font-bold text-[#0C0F0A] hover:bg-[#B9F005]/90"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      {releaseSlides.length > 1
                        ? `Download Semua (${releaseSlides.length} PNG)`
                        : "Download PNG (1080×1350)"}
                    </Button>
                    <Button
                      size="sm"
                      disabled={postingIg}
                      onClick={handlePostToInstagram}
                      className="bg-[#FF8E72] text-xs font-bold text-[#0C0F0A] hover:bg-[#FF8E72]/90"
                    >
                      {postingIg ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      {postingIg
                        ? igPostStatus || "Posting..."
                        : releaseSlides.length > 1
                          ? `Post Carousel (${releaseSlides.length} Slide)`
                          : "Post ke @nawaknow"}
                    </Button>
                  </>
                )}

                {draft.template === "reels" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowSafeZone((v) => !v)}
                      className={`border-white/15 bg-transparent text-xs hover:bg-white/10 ${
                        showSafeZone
                          ? "border-[#B9F005] text-[#B9F005]"
                          : "text-white"
                      }`}
                    >
                      {showSafeZone ? "Sembunyikan Safe Zone" : "Safe Zone"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReelsPreviewTransparent((v) => !v)}
                      className="border-white/15 bg-transparent text-xs text-white hover:bg-white/10"
                    >
                      {reelsPreviewTransparent
                        ? "Tampilkan Background"
                        : "Mode Transparan"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleDownloadReelsTransparentPng}
                      className="bg-[#B9F005] text-xs font-bold text-[#0C0F0A] hover:bg-[#B9F005]/90"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      PNG Transparan
                    </Button>
                    {videoFileUrl && (
                      <>
                        <Button
                          size="sm"
                          disabled={renderProgress !== null || postingIg}
                          onClick={handleExportVideo}
                          className="bg-white text-xs font-bold text-[#0C0F0A] hover:bg-white/90"
                        >
                          <Film className="mr-1.5 h-3.5 w-3.5" />
                          {renderProgress !== null
                            ? `Rendering ${renderProgress}%`
                            : "Export Video + Hook"}
                        </Button>
                        <Button
                          size="sm"
                          disabled={renderProgress !== null || postingIg}
                          onClick={handlePostToInstagram}
                          className="bg-[#FF8E72] text-xs font-bold text-[#0C0F0A] hover:bg-[#FF8E72]/90"
                        >
                          {postingIg ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          {postingIg ? igPostStatus || "Posting..." : "Post ke @nawaknow"}
                        </Button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>

            {igPostResult ? (
              <div
                className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  igPostResult.ok
                    ? "border-green-500/40 bg-green-500/10 text-green-300"
                    : "border-red-500/40 bg-red-500/10 text-red-300"
                }`}
              >
                {igPostResult.message}
              </div>
            ) : null}

            {/* Canvas Preview Area */}
            {draft.template === "carousel" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-white/50">
                    Slide 1 — Cover
                  </span>
                  <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0C0F0A]">
                    <canvas
                      ref={slide1Ref}
                      className="aspect-[4/5] w-full object-contain"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-white/50">
                    Slide 2 — Detail
                  </span>
                  <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0C0F0A]">
                    <canvas
                      ref={slide2Ref}
                      className="aspect-[4/5] w-full object-contain"
                    />
                  </div>
                </div>
              </div>
            )}

            {draft.template === "release" && (
              <div className="space-y-4">
                {/* NawRELEASE! Multi-Slide Carousel Bar (1-10) */}
                <div className="rounded-lg border border-white/10 bg-[#0C0F0A] p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                      Slide NAWRELEASE! ({releaseSlides.length}/10)
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleAutoFillReleaseCarousel}
                        className="inline-flex items-center gap-1 rounded border border-[#B9F005]/40 bg-[#B9F005]/10 px-2 py-1 text-[11px] font-semibold text-[#B9F005] transition hover:bg-[#B9F005] hover:text-[#0C0F0A]"
                      >
                        <Sparkles className="h-3 w-3" />
                        Auto 5 Rilisan
                      </button>
                      <button
                        type="button"
                        onClick={handleBuildReleaseCarouselCaption}
                        className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[11px] font-medium text-white/80 transition hover:border-white/35 hover:text-white"
                      >
                        Rangkum Caption
                      </button>
                      <button
                        type="button"
                        disabled={releaseSlides.length >= 10}
                        onClick={handleAddBlankReleaseSlide}
                        className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[11px] font-medium text-white/80 transition hover:border-white/35 hover:text-white disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                        Slide Kosong
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {releaseSlides.map((slide, idx) => {
                      const active = idx === activeReleaseIndex;
                      return (
                        <div
                          key={slide.id}
                          className={`inline-flex items-center overflow-hidden rounded-md border text-xs transition ${
                            active
                              ? "border-[#B9F005] bg-[#B9F005]/15 text-[#B9F005]"
                              : "border-white/10 bg-white/5 text-white/70 hover:border-white/25"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectReleaseSlide(idx)}
                            className="max-w-[140px] truncate px-2.5 py-1 text-left font-medium"
                            title={slide.title}
                          >
                            {idx + 1}. {slide.title}
                          </button>
                          {active && releaseSlides.length > 1 && (
                            <div className="flex items-center border-l border-white/10 pr-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveReleaseSlide(idx, -1)}
                                className="px-1 py-1 text-[10px] hover:text-white disabled:opacity-30"
                                title="Geser kiri"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                disabled={idx === releaseSlides.length - 1}
                                onClick={() => handleMoveReleaseSlide(idx, 1)}
                                className="px-1 py-1 text-[10px] hover:text-white disabled:opacity-30"
                                title="Geser kanan"
                              >
                                →
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveReleaseSlide(idx)}
                                className="px-1 py-1 text-red-400 hover:text-red-300"
                                title="Hapus slide ini"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[10px] text-white/45">
                    Tip: klik tombol <strong className="text-[#FF8E72]">+ Slide</strong> di daftar artikel sebelah kiri untuk menambah lagu/rilisan berbeda (maks 10 slide dalam 1 carousel).
                  </p>
                </div>

                <div className="mx-auto max-w-[460px]">
                  <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0C0F0A]">
                    <canvas
                      ref={releaseRef}
                      className="aspect-[4/5] w-full object-contain"
                    />
                  </div>
                </div>
              </div>
            )}

            {draft.template === "reels" && (
              <div className="mx-auto max-w-[340px]">
                <div
                  className="relative aspect-[9/16] w-full overflow-hidden rounded-lg border border-white/10 bg-[#0C0F0A]"
                  style={
                    reelsPreviewTransparent
                      ? {
                          backgroundImage:
                            "linear-gradient(45deg, #222 25%, transparent 25%), linear-gradient(-45deg, #222 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #222 75%), linear-gradient(-45deg, transparent 75%, #222 75%)",
                          backgroundSize: "20px 20px",
                          backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                        }
                      : undefined
                  }
                >
                  {videoFileUrl && !reelsPreviewTransparent && (
                    <video
                      key={videoFileUrl}
                      src={videoFileUrl}
                      controls
                      playsInline
                      loop
                      onLoadedMetadata={() => setPreviewShowHook(true)}
                      onTimeUpdate={(e) => {
                        const shouldShow = e.currentTarget.currentTime <= hookSeconds;
                        setPreviewShowHook((prev) =>
                          prev === shouldShow ? prev : shouldShow
                        );
                      }}
                      onSeeked={(e) => {
                        setPreviewShowHook(e.currentTarget.currentTime <= hookSeconds);
                      }}
                      onEnded={() => setPreviewShowHook(true)}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <canvas
                    ref={reelsRef}
                    className={
                      videoFileUrl && !reelsPreviewTransparent
                        ? "pointer-events-none absolute inset-0 h-full w-full object-contain"
                        : "h-full w-full object-contain"
                    }
                  />
                  {showSafeZone && (
                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between text-[9px] font-semibold uppercase tracking-wider text-white/90">
                      <div className="flex h-[11%] items-center justify-center border-b border-dashed border-[#FF8E72]/80 bg-[#FF8E72]/20">
                        Header / Status Bar
                      </div>
                      <div className="relative flex-1">
                        <div className="absolute bottom-2 right-0 flex h-[56%] w-[16%] items-center justify-center border-l border-t border-dashed border-[#FF8E72]/80 bg-[#FF8E72]/20 text-center leading-tight">
                          Like &amp; Share
                        </div>
                      </div>
                      <div className="flex h-[20%] items-center justify-center border-t border-dashed border-[#FF8E72]/80 bg-[#FF8E72]/20">
                        Caption &amp; Username Area
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Caption Generator Box */}
          <div className="rounded-xl border border-white/10 bg-[#141711] p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B9F005]">
                Caption Siap Upload (IG / TikTok / Shorts)
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCopyCaption}
                className="h-7 border-white/15 bg-transparent px-2.5 text-xs text-white hover:bg-white/10"
              >
                {copiedCaption ? (
                  <>
                    <Check className="mr-1 h-3.5 w-3.5 text-[#B9F005]" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="mr-1 h-3.5 w-3.5" />
                    Copy Caption
                  </>
                )}
              </Button>
            </div>
            <textarea
              rows={5}
              value={draft.caption}
              onChange={(e) =>
                setDraft((p) => ({ ...p, caption: e.target.value }))
              }
              className="w-full rounded-lg border border-white/10 bg-[#0C0F0A] p-3 text-xs leading-relaxed text-white/90 focus:border-[#B9F005] focus:outline-none"
            />
          </div>
        </section>
      </main>
    </div>
  );
}
