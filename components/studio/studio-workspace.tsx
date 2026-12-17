"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { upload } from "@vercel/blob/client";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  Film,
  Flame,
  HelpCircle,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Loader2,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";

import type { ScheduledPostItem } from "@/app/api/social/schedule/route";

import { getWeeklyChartPeriodLabel } from "@/lib/chart";
import type { MusicFeedItem } from "@/lib/music-feed";
import {
  buildDraftFromArticle,
  NAWA_COLORS,
  PALETTE_PRESETS,
  suggestPresetForCategory,
  type ChartEntry,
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
  renderCarouselSlide3,
  renderChartSlide,
  renderEventSlide,
  renderQuoteSlide,
  renderReelsCanvas,
  renderReleaseSlide,
} from "@/lib/studio/renderer";
import { Button } from "@/components/ui/button";

interface StudioWorkspaceProps {
  articles: MusicFeedItem[];
  dryRun?: boolean;
}

const TEMPLATE_OPTIONS: {
  id: StudioTemplate;
  label: string;
  desc: string;
  size: string;
}[] = [
  {
    id: "carousel",
    label: "Carousel Berita",
    desc: "1–3 Slide (Cover + Ringkasan)",
    size: "1080×1350",
  },
  {
    id: "release",
    label: "Nawrelease",
    desc: "Khusus Rilisan Lagu / Album",
    size: "1080×1350",
  },
  {
    id: "event",
    label: "Weekly Gigs",
    desc: "1–10 Slide Agenda Event",
    size: "1080×1350",
  },
  {
    id: "chart",
    label: "Top 5 Chart",
    desc: "Poster Chart Mingguan",
    size: "1080×1350",
  },
  {
    id: "quote",
    label: "Quote Artis",
    desc: "9:16 Story / 4:5 Feed",
    size: "1080×1920",
  },
  {
    id: "reels",
    label: "Reels 3 Detik",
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

interface EventSearchItem {
  id: string;
  title: string;
  snippet: string;
  url: string;
  imageUrl: string;
  source: string;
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
  eventTitle?: string;
  eventDateCity?: string;
  eventMeta?: string;
  eventBlurb?: string;
  eventIsCover?: boolean;
  eventCoverHeadline?: string;
  eventCoverSubtitle?: string;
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
    eventTitle: d.eventTitle,
    eventDateCity: d.eventDateCity,
    eventMeta: d.eventMeta,
    eventBlurb: d.eventBlurb,
    eventIsCover: d.eventIsCover,
    eventCoverHeadline: d.eventCoverHeadline,
    eventCoverSubtitle: d.eventCoverSubtitle,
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
    eventTitle: slide.eventTitle ?? base.eventTitle,
    eventDateCity: slide.eventDateCity ?? base.eventDateCity,
    eventMeta: slide.eventMeta ?? base.eventMeta,
    eventBlurb: slide.eventBlurb ?? base.eventBlurb,
    eventIsCover: slide.eventIsCover ?? false,
    eventCoverHeadline: slide.eventCoverHeadline ?? base.eventCoverHeadline,
    eventCoverSubtitle: slide.eventCoverSubtitle ?? base.eventCoverSubtitle,
    photoX: slide.photoX,
    photoY: slide.photoY,
    photoZoom: slide.photoZoom,
    textSizeScale: slide.textSizeScale,
    textOffsetX: slide.textOffsetX,
    textOffsetY: slide.textOffsetY,
  };
}

function createInitialEventSlides(): ReleaseSlideDraft[] {
  return [
    {
      id: "evt-cover",
      title: "Cover Weekly Gigs",
      eventIsCover: true,
      eventCoverHeadline: "WEEKLY GIGS!",
      eventCoverSubtitle: "AGENDA KONSER & PANGGUNG PILIHAN MINGGU INI",
      imageUrl: "",
      secondaryImageUrl: "",
      releaseLead: "",
      releaseBlurb: "",
      eventTitle: "",
      eventDateCity: "",
      eventMeta: "",
      eventBlurb: "Agenda konser & gigs pilihan minggu ini • now I know with nawaknow",
      photoX: 0.5,
      photoY: 0.35,
      photoZoom: 1,
      textSizeScale: 1,
      textOffsetX: 0,
      textOffsetY: 0,
    },
    {
      id: "evt-1",
      title: "Event 1",
      eventIsCover: false,
      imageUrl: "",
      secondaryImageUrl: "",
      releaseLead: "",
      releaseBlurb: "",
      eventTitle: "Nama Event Musik",
      eventDateCity: "SAB, 19 DES • JAKARTA",
      eventMeta: "Venue / Lokasi • HTM • Lineup Artis",
      eventBlurb: "Agenda konser & gigs pilihan minggu ini • now I know with nawaknow",
      photoX: 0.5,
      photoY: 0.35,
      photoZoom: 1,
      textSizeScale: 1,
      textOffsetX: 0,
      textOffsetY: 0,
    },
  ];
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
  if (!seconds || seconds <= 0) return "Shorts";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatRelativeAge(iso?: string, nowMs = 0): string {
  if (!iso || !nowMs) return "";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffDays = Math.floor((nowMs - ts) / 86_400_000);
  if (diffDays <= 0) return "Hari ini";
  if (diffDays === 1) return "Kemarin";
  if (diffDays < 30) return `${diffDays}h lalu`;
  return `${Math.floor(diffDays / 30)}bln lalu`;
}

function MultiSlidePreviewThumb({
  slide,
  baseDraft,
  palette,
  isEventMode,
}: {
  slide: ReleaseSlideDraft;
  baseDraft: StudioDraft;
  palette: PalettePreset;
  isEventMode: boolean;
}) {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      if (cancelled || !thumbRef.current) return;
      const slideDraft = applyReleaseSlideToDraft(baseDraft, slide);
      if (isEventMode) {
        await renderEventSlide(thumbRef.current, slideDraft, palette);
      } else {
        await renderReleaseSlide(thumbRef.current, slideDraft, palette);
      }
    };
    void draw();
    return () => {
      cancelled = true;
    };
  }, [slide, baseDraft, palette, isEventMode]);

  return (
    <canvas
      ref={thumbRef}
      className="aspect-[4/5] w-full object-contain"
    />
  );
}

function CarouselSlidePreviewThumb({
  slideIndex,
  draft,
  palette,
}: {
  slideIndex: 0 | 1 | 2;
  draft: StudioDraft;
  palette: PalettePreset;
}) {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const draw = async () => {
        if (cancelled || !thumbRef.current) return;
        if (slideIndex === 0) {
          await renderCarouselSlide1(thumbRef.current, draft, palette);
        } else if (slideIndex === 1) {
          await renderCarouselSlide2(thumbRef.current, draft, palette);
        } else {
          await renderCarouselSlide3(thumbRef.current, draft, palette);
        }
      };
      void draw();
    }, 90);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [slideIndex, draft, palette]);

  return (
    <canvas
      ref={thumbRef}
      className="h-full w-full object-contain"
    />
  );
}

interface ChartSlideDraft {
  id: string;
  sourceLabel: "Spotify" | "Apple Music";
  chartTitle: string;
  chartSubtitle: string;
  chartEntries: ChartEntry[];
}

function ChartSlidePreviewThumb({
  slide,
  baseDraft,
  palette,
}: {
  slide: ChartSlideDraft;
  baseDraft: StudioDraft;
  palette: PalettePreset;
}) {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const draw = async () => {
        if (cancelled || !thumbRef.current) return;
        const slideDraft: StudioDraft = {
          ...baseDraft,
          template: "chart",
          chartTitle: slide.chartTitle,
          chartSubtitle: slide.chartSubtitle,
          chartEntries: slide.chartEntries,
        };
        await renderChartSlide(thumbRef.current, slideDraft, palette);
      };
      void draw();
    }, 90);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [slide, baseDraft, palette]);

  return <canvas ref={thumbRef} className="h-full w-full object-contain" />;
}

function summarizeToLimit(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, Math.max(10, maxChars - 1));
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > maxChars * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[,.;:!?-]+$/, "")}…`;
}

function AutoResizeTextarea({
  value,
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      className={`overflow-hidden resize-none ${className}`}
      {...props}
    />
  );
}

function FitArtboard({
  width,
  height,
  onCanvasClick,
  children,
}: {
  width: number;
  height: number;
  onCanvasClick?: (nx: number, ny: number) => void;
  children: React.ReactNode;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.42);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const pad = 16;
      const w = Math.max(120, el.clientWidth - pad);
      const h = Math.max(120, el.clientHeight - pad);
      setScale(Math.min(w / width, h / height, 1));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);

  return (
    <div
      ref={stageRef}
      className="relative min-h-[180px] flex-1 w-full overflow-hidden"
    >
      <div
        onClick={(e) => {
          if (!onCanvasClick) return;
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
          onCanvasClick(nx, ny);
        }}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: `${width}px`,
          height: `${height}px`,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: "center center",
        }}
        className={`bg-[#0C0F0A] ${onCanvasClick ? "cursor-pointer" : ""}`}
        title={onCanvasClick ? "Klik elemen untuk fokus ke field editor" : undefined}
      >
        {children}
      </div>
    </div>
  );
}

export function StudioWorkspace({
  articles,
  dryRun = false,
}: StudioWorkspaceProps) {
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
  const [eventSlides, setEventSlides] = useState<ReleaseSlideDraft[]>(() =>
    createInitialEventSlides()
  );
  const [activeEventIndex, setActiveEventIndex] = useState(0);
  const lastEventIndexRef = useRef(0);
  const [chartSlides, setChartSlides] = useState<ChartSlideDraft[]>([]);
  const [activeChartIndex, setActiveChartIndex] = useState<0 | 1>(0);
  const lastChartIndexRef = useRef(0);

  const [palette, setPalette] = useState<PalettePreset>(() =>
    initialArticle
      ? suggestPresetForCategory(initialArticle.category)
      : PALETTE_PRESETS[0]
  );
  const [captionsByFormat, setCaptionsByFormat] = useState<
    Partial<Record<StudioTemplate, string>>
  >(() => ({
    carousel: draft.caption,
    release: draft.caption,
    event: "",
    chart: "",
    quote: "",
    reels: "",
  }));
  const [captionDirtyByFormat, setCaptionDirtyByFormat] = useState<
    Partial<Record<StudioTemplate, boolean>>
  >({});

  const [reelsPreviewTransparent, setReelsPreviewTransparent] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"pending" | "all" | "done">("pending");
  const [dateFilter, setDateFilter] = useState<"7d" | "30d" | "all">("all");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [openSections, setOpenSections] = useState({
    text: true,
    caption: true,
    media: true,
    palette: true,
  });
  const [queueDrawerOpen, setQueueDrawerOpen] = useState(false);
  const editorScrollRef = useRef<HTMLDivElement | null>(null);
  const textSectionRef = useRef<HTMLDivElement | null>(null);
  const captionSectionRef = useRef<HTMLDivElement | null>(null);
  const mediaSectionRef = useRef<HTMLDivElement | null>(null);
  const paletteSectionRef = useRef<HTMLDivElement | null>(null);
  const [doneByFormat, setDoneByFormat] = useState<
    Partial<Record<StudioTemplate, string[]>>
  >({});
  const [scheduleArticleMap, setScheduleArticleMap] = useState<
    Record<string, { template: StudioTemplate; articleIds: string[] }>
  >({});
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
  const [eventSearchQuery, setEventSearchQuery] = useState<string>(
    "konser musik jakarta desember 2026"
  );
  const [eventSearchResults, setEventSearchResults] = useState<EventSearchItem[]>([]);
  const [searchingEvents, setSearchingEvents] = useState(false);
  const [eventSearchError, setEventSearchError] = useState<string>("");
  const [eventSearchMode, setEventSearchMode] = useState<"cse" | "rss" | "">("");
  const [hookSeconds, setHookSeconds] = useState<number>(3);
  const [previewShowHook, setPreviewShowHook] = useState<boolean>(true);
  const [renderProgress, setRenderProgress] = useState<number | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [postingIg, setPostingIg] = useState(false);
  const postingLockRef = useRef(false);
  const [targetInstagram, setTargetInstagram] = useState(true);
  const [targetFacebook, setTargetFacebook] = useState(false);
  const alsoPostToFacebook = targetFacebook;
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const postMenuFirstItemRef = useRef<HTMLButtonElement | null>(null);
  const [postTargetResults, setPostTargetResults] = useState<{
    instagram?: { ok: boolean; message: string };
    facebook?: { ok: boolean; message: string };
    lastBody?: Record<string, unknown>;
  } | null>(null);
  const [multiPreviewMode, setMultiPreviewMode] = useState<"single" | "grid">(
    "single"
  );
  const [igPostStatus, setIgPostStatus] = useState<string>("");
  const [igPostResult, setIgPostResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduledAtInput, setScheduledAtInput] = useState<string>(() => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [scheduleQueue, setScheduleQueue] = useState<ScheduledPostItem[]>([]);
  const [scheduleConfigured, setScheduleConfigured] = useState<boolean>(true);
  const [loadingScheduleQueue, setLoadingScheduleQueue] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [queueViewMode, setQueueViewMode] = useState<"list" | "grid">("list");
  const [activeCarouselSlide, setActiveCarouselSlide] = useState<0 | 1 | 2>(0);
  const [autoMenuOpen, setAutoMenuOpen] = useState(false);
  const [postConfirmOpen, setPostConfirmOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    ok: boolean;
    message: string;
    undo?: { label: string; onUndo: () => void };
  } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);
  const [articlePanelOpen, setArticlePanelOpen] = useState(true);
  const [articleMenuOpen, setArticleMenuOpen] = useState(false);
  const [brokenThumbIds, setBrokenThumbIds] = useState<Record<string, boolean>>(
    {}
  );
  const [loadingTop5Chart, setLoadingTop5Chart] = useState(false);
  const [chartFetchedAt, setChartFetchedAt] = useState<string | null>(null);
  const [chartWeekLabel, setChartWeekLabel] = useState<string | null>(null);
  const [chartErrors, setChartErrors] = useState<{
    spotify?: string;
    apple?: string;
  }>({});
  const [chartManualEdited, setChartManualEdited] = useState(false);

  const notifyFeedback = (
    ok: boolean,
    message: string,
    undo?: { label: string; onUndo: () => void }
  ) => {
    setActionFeedback({ ok, message, undo });
    setTimeout(
      () => {
        setActionFeedback((cur) => (cur?.message === message ? null : cur));
      },
      undo ? 6000 : 4000
    );
  };

  const slide1Ref = useRef<HTMLCanvasElement | null>(null);
  const slide2Ref = useRef<HTMLCanvasElement | null>(null);
  const slide3Ref = useRef<HTMLCanvasElement | null>(null);
  const releaseRef = useRef<HTMLCanvasElement | null>(null);
  const reelsRef = useRef<HTMLCanvasElement | null>(null);
  const hydratedStorageRef = useRef(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const hadLegacy = localStorage.getItem("nawa-studio-done-ids");
        const migrated = localStorage.getItem("nawa-studio-done-v2-migrated");
        if (hadLegacy !== null || migrated !== "1") {
          localStorage.removeItem("nawa-studio-done-ids");
          localStorage.setItem("nawa-studio-done-v2-migrated", "1");
          if (hadLegacy) {
            notifyFeedback(
              true,
              "Status Selesai lama direset ke Belum karena kini dilacak per format (hanya Post & Jadwal)."
            );
          }
        }
        const loadedByFormat: Partial<Record<StudioTemplate, string[]>> = {};
        for (const tpl of TEMPLATE_OPTIONS) {
          const raw = localStorage.getItem(`nawa-studio-done-v2-${tpl.id}`);
          if (raw) {
            const parsed = JSON.parse(raw) as unknown;
            if (Array.isArray(parsed)) {
              loadedByFormat[tpl.id] = parsed.filter(
                (v): v is string => typeof v === "string"
              );
            }
          }
        }
        setDoneByFormat(loadedByFormat);

        const rawSchedMap = localStorage.getItem(
          "nawa-studio-schedule-articles-v1"
        );
        if (rawSchedMap) {
          const parsedMap = JSON.parse(rawSchedMap) as Record<
            string,
            { template: StudioTemplate; articleIds: string[] }
          >;
          if (parsedMap && typeof parsedMap === "object") {
            setScheduleArticleMap(parsedMap);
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
            captionsByFormat?: Partial<Record<StudioTemplate, string>>;
            captionDirtyByFormat?: Partial<Record<StudioTemplate, boolean>>;
          };
          if (parsed.selectedId) setSelectedId(parsed.selectedId);
          const restoredCaptions: Partial<Record<StudioTemplate, string>> =
            parsed.captionsByFormat && typeof parsed.captionsByFormat === "object"
              ? parsed.captionsByFormat
              : parsed.draft
                ? { [parsed.draft.template]: parsed.draft.caption }
                : {};
          if (parsed.captionsByFormat || parsed.draft) {
            setCaptionsByFormat(restoredCaptions);
          }
          if (
            parsed.captionDirtyByFormat &&
            typeof parsed.captionDirtyByFormat === "object"
          ) {
            setCaptionDirtyByFormat(parsed.captionDirtyByFormat);
          }
          if (parsed.draft) {
            const tplCaption = restoredCaptions[parsed.draft.template] ?? "";
            setDraft({ ...parsed.draft, caption: tplCaption });
          }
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
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (!file) continue;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              const dataUrl = reader.result;
              setDraft((prev) => ({
                ...prev,
                imageUrl: dataUrl,
                ...(!prev.secondaryImageUrl
                  ? { secondaryImageUrl: dataUrl }
                  : {}),
                ...(!prev.thirdImageUrl ? { thirdImageUrl: dataUrl } : {}),
              }));
            }
          };
          reader.readAsDataURL(file);
          e.preventDefault();
          break;
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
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
            captionsByFormat,
            captionDirtyByFormat,
          })
        );
      } catch {
        // ignore quota errors
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    selectedId,
    draft,
    releaseSlides,
    activeReleaseIndex,
    palette.id,
    captionsByFormat,
    captionDirtyByFormat,
  ]);

  const doneSet = useMemo(
    () => new Set(doneByFormat[draft.template] || []),
    [doneByFormat, draft.template]
  );

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const maxAgeMs =
      dateFilter === "7d"
        ? 7 * 86_400_000
        : dateFilter === "30d"
          ? 30 * 86_400_000
          : Infinity;
    return feedArticles.filter((a) => {
      const isDone = doneSet.has(a.id);
      if (statusFilter === "pending" && isDone) return false;
      if (statusFilter === "done" && !isDone) return false;
      if (maxAgeMs !== Infinity && a.publishedAt) {
        const ts = Date.parse(a.publishedAt);
        if (!Number.isNaN(ts) && nowMs - ts > maxAgeMs) return false;
      }
      const catMatch =
        categoryFilter === "All" ||
        a.category.toLowerCase() === categoryFilter.toLowerCase();
      if (!catMatch) return false;
      if (!q) return true;
      return `${a.title} ${a.source} ${a.category}`.toLowerCase().includes(q);
    });
  }, [feedArticles, searchQuery, categoryFilter, statusFilter, dateFilter, nowMs, doneSet]);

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
        if (draft.carouselSlideCount === 3 && slide3Ref.current) {
          await renderCarouselSlide3(slide3Ref.current, draft, palette);
        }
      } else if (draft.template === "release") {
        if (releaseRef.current) {
          await renderReleaseSlide(releaseRef.current, draft, palette);
        }
      } else if (draft.template === "event") {
        if (releaseRef.current) {
          await renderEventSlide(releaseRef.current, draft, palette);
        }
      } else if (draft.template === "chart") {
        if (releaseRef.current) {
          await renderChartSlide(releaseRef.current, draft, palette);
        }
      } else if (draft.template === "quote") {
        if (releaseRef.current) {
          await renderQuoteSlide(releaseRef.current, draft, palette);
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

  const isEventTemplate = draft.template === "event";
  const multiSlides = isEventTemplate ? eventSlides : releaseSlides;
  const activeMultiIndex = isEventTemplate ? activeEventIndex : activeReleaseIndex;
  const setMultiSlides = isEventTemplate ? setEventSlides : setReleaseSlides;
  const setActiveMultiIndex = isEventTemplate
    ? setActiveEventIndex
    : setActiveReleaseIndex;

  useEffect(() => {
    if (draft.template !== "release" && draft.template !== "event") return;
    const isEvt = draft.template === "event";
    const activeIdx = isEvt ? activeEventIndex : activeReleaseIndex;
    const lastRef = isEvt ? lastEventIndexRef : lastReleaseIndexRef;
    if (lastRef.current !== activeIdx) {
      lastRef.current = activeIdx;
      return;
    }
    const setter = isEvt ? setEventSlides : setReleaseSlides;
    setter((prev) =>
      prev.map((slide, idx) =>
        idx === activeIdx
          ? {
              ...slide,
              imageUrl: draft.imageUrl,
              secondaryImageUrl: draft.secondaryImageUrl,
              releaseLead: draft.releaseLead,
              releaseBlurb: draft.releaseBlurb,
              eventTitle: draft.eventTitle,
              eventDateCity: draft.eventDateCity,
              eventMeta: draft.eventMeta,
              eventBlurb: draft.eventBlurb,
              eventIsCover: draft.eventIsCover,
              eventCoverHeadline: draft.eventCoverHeadline,
              eventCoverSubtitle: draft.eventCoverSubtitle,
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
    activeEventIndex,
    draft.template,
    draft.imageUrl,
    draft.secondaryImageUrl,
    draft.releaseLead,
    draft.releaseBlurb,
    draft.eventTitle,
    draft.eventDateCity,
    draft.eventMeta,
    draft.eventBlurb,
    draft.eventIsCover,
    draft.eventCoverHeadline,
    draft.eventCoverSubtitle,
    draft.photoX,
    draft.photoY,
    draft.photoZoom,
    draft.textSizeScale,
    draft.textOffsetX,
    draft.textOffsetY,
  ]);

  useEffect(() => {
    if (draft.template !== "chart" || chartSlides.length === 0) return;
    if (lastChartIndexRef.current !== activeChartIndex) {
      lastChartIndexRef.current = activeChartIndex;
      return;
    }
    setChartSlides((prev) =>
      prev.map((s, idx) =>
        idx === activeChartIndex
          ? {
              ...s,
              chartTitle: draft.chartTitle || s.chartTitle,
              chartSubtitle: draft.chartSubtitle ?? s.chartSubtitle,
              chartEntries: draft.chartEntries || s.chartEntries,
            }
          : s
      )
    );
  }, [
    draft.template,
    draft.chartTitle,
    draft.chartSubtitle,
    draft.chartEntries,
    activeChartIndex,
    chartSlides.length,
  ]);

  const handleSelectChartSlide = (idx: 0 | 1) => {
    const target = chartSlides[idx];
    if (!target) return;
    setActiveChartIndex(idx);
    setDraft((prev) => ({
      ...prev,
      template: "chart",
      chartTitle: target.chartTitle,
      chartSubtitle: target.chartSubtitle,
      chartEntries: target.chartEntries,
    }));
  };

  const buildWeeklyChartCaption = (
    slides: ChartSlideDraft[],
    weekLabel: string
  ) => {
    const sections = slides.map((s) => {
      const icon = s.sourceLabel === "Spotify" ? "🎧" : "🍎";
      const lines = s.chartEntries
        .slice(0, 5)
        .map((e) => `${e.rank}. ${e.artist} — "${e.track}"`);
      return `${icon} ${s.sourceLabel.toUpperCase()} TOP 5:\n${lines.join("\n")}`;
    });
    return [
      `🔥 TOP 5 LAGU INDONESIA MINGGU INI (${weekLabel}):`,
      "",
      ...sections.flatMap((sec) => [sec, ""]),
      "Lagu mana yang paling sering lu puter minggu ini? Tulis di komentar!",
      "",
      "#Nawaknow #ChartIndonesia #Top5Lagu #WeeklyChart #MusikIndonesia #SpotifyID #AppleMusicID",
    ].join("\n");
  };

  const handleSelectReleaseSlide = (idx: number) => {
    const target = multiSlides[idx];
    if (!target) return;
    setActiveMultiIndex(idx);
    setDraft((prev) => applyReleaseSlideToDraft(prev, target));
  };

  const handleAddArticleToReleaseCarousel = (item: MusicFeedItem) => {
    if (multiSlides.length >= 10) return;
    const itemDraft = buildDraftFromArticle(item);
    const nextSlide = toReleaseSlide(itemDraft, item);
    if (isEventTemplate) nextSlide.eventIsCover = false;
    const nextIndex = multiSlides.length;
    setMultiSlides((prev) => [...prev, nextSlide]);
    setActiveMultiIndex(nextIndex);
    setSelectedId(item.id);
    setDraft((prev) => ({
      ...applyReleaseSlideToDraft(prev, nextSlide),
      template: isEventTemplate ? "event" : "release",
    }));
  };

  const handleAddBlankReleaseSlide = () => {
    if (multiSlides.length >= 10) return;
    const nextSlide: ReleaseSlideDraft = {
      id: `${isEventTemplate ? "evt" : "rel"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: isEventTemplate
        ? `Event ${multiSlides.length}`
        : `Slide ${multiSlides.length + 1}`,
      imageUrl: "",
      secondaryImageUrl: "",
      releaseLead:
        "**Nama Artis** resmi merilis single terbaru bertajuk *“Judul Lagu”*.",
      releaseBlurb: draft.releaseBlurb,
      eventIsCover: false,
      eventTitle: "Nama Event Musik",
      eventDateCity: "SAB, 19 DES • JAKARTA",
      eventMeta: "Venue / Lokasi • HTM • Lineup Artis",
      eventBlurb: draft.eventBlurb,
      photoX: 0.5,
      photoY: 0.35,
      photoZoom: 1,
      textSizeScale: 1,
      textOffsetX: 0,
      textOffsetY: 0,
    };
    const nextIndex = multiSlides.length;
    setMultiSlides((prev) => [...prev, nextSlide]);
    setActiveMultiIndex(nextIndex);
    setDraft((prev) => applyReleaseSlideToDraft(prev, nextSlide));
  };

  const handleRemoveReleaseSlide = (idx: number) => {
    if (multiSlides.length <= 1) return;
    const nextSlides = multiSlides.filter((_, i) => i !== idx);
    const nextIdx = Math.min(idx, nextSlides.length - 1);
    setMultiSlides(nextSlides);
    setActiveMultiIndex(nextIdx);
    setDraft((prev) => applyReleaseSlideToDraft(prev, nextSlides[nextIdx]));
  };

  const handleDuplicateReleaseSlide = (idx: number) => {
    if (multiSlides.length >= 10) return;
    const source = multiSlides[idx];
    if (!source) return;
    const copySlide: ReleaseSlideDraft = {
      ...source,
      id: `${isEventTemplate ? "evt" : "rel"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      eventIsCover: false,
    };
    const nextSlides = [...multiSlides];
    nextSlides.splice(idx + 1, 0, copySlide);
    setMultiSlides(nextSlides);
    setActiveMultiIndex(idx + 1);
    setDraft((prev) => applyReleaseSlideToDraft(prev, copySlide));
  };

  const handleMoveReleaseSlide = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= multiSlides.length) return;
    const nextSlides = [...multiSlides];
    const [moved] = nextSlides.splice(idx, 1);
    nextSlides.splice(targetIdx, 0, moved);
    setMultiSlides(nextSlides);
    setActiveMultiIndex(targetIdx);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShortcutHelpOpen(false);
        setConfirmDialog(null);
        setPostMenuOpen(false);
        setAutoMenuOpen(false);
        setScheduleOpen(false);
        setPostConfirmOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setShortcutHelpOpen((v) => !v);
        return;
      }
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (draft.template === "carousel") {
        const count = draft.carouselSlideCount ?? 2;
        if (count <= 1) return;
        e.preventDefault();
        setActiveCarouselSlide((prev) => {
          const next =
            e.key === "ArrowLeft"
              ? Math.max(0, prev - 1)
              : Math.min(count - 1, prev + 1);
          return next as 0 | 1 | 2;
        });
      } else if (draft.template === "release" || draft.template === "event") {
        if (multiSlides.length <= 1) return;
        e.preventDefault();
        const nextIdx =
          e.key === "ArrowLeft"
            ? Math.max(0, activeMultiIndex - 1)
            : Math.min(multiSlides.length - 1, activeMultiIndex + 1);
        if (nextIdx !== activeMultiIndex) {
          handleSelectReleaseSlide(nextIdx);
        }
      } else if (draft.template === "chart" && chartSlides.length > 1) {
        e.preventDefault();
        const nextIdx = (
          e.key === "ArrowLeft"
            ? Math.max(0, activeChartIndex - 1)
            : Math.min(chartSlides.length - 1, activeChartIndex + 1)
        ) as 0 | 1;
        if (nextIdx !== activeChartIndex) {
          handleSelectChartSlide(nextIdx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleAutoFillReleaseCarousel = () => {
    const targetCategory = isEventTemplate ? "gigs" : "releases";
    const pool = feedArticles.filter(
      (a) => a.category.toLowerCase() === targetCategory && !doneSet.has(a.id)
    );
    const fallbackPool =
      pool.length > 0 ? pool : feedArticles.filter((a) => !doneSet.has(a.id));
    const picked = fallbackPool.slice(0, 5);
    if (picked.length === 0) {
      notifyFeedback(false, "Belum ada artikel yang cocok untuk diisi otomatis.");
      return;
    }

    if (isEventTemplate) {
      const cover = eventSlides[0]?.eventIsCover
        ? eventSlides[0]
        : createInitialEventSlides()[0];
      const evtItems = picked.map((item) => ({
        ...toReleaseSlide(buildDraftFromArticle(item), item),
        eventIsCover: false,
      }));
      const nextSlides = [cover, ...evtItems].slice(0, 10);
      setEventSlides(nextSlides);
      setActiveEventIndex(0);
      setSelectedId(picked[0].id);
      setDraft((prev) => ({
        ...applyReleaseSlideToDraft(prev, nextSlides[0]),
        template: "event",
      }));
      notifyFeedback(true, `${evtItems.length} slide gigs diisi otomatis.`);
      return;
    }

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
    notifyFeedback(true, `${slides.length} slide rilisan diisi otomatis.`);
  };

  const loadTop5ChartData = async (
    source: "spotify" | "apple" | "both" = "both",
    fresh = false
  ) => {
    if (loadingTop5Chart) return;
    setLoadingTop5Chart(true);
    try {
      const res = await fetch(
        `/api/studio/chart?source=${source}${fresh ? "&fresh=1" : ""}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        weekLabel?: string;
        fetchedAt?: string;
        source?: string;
        entries?: ChartEntry[];
        spotify?: { source: string; entries: ChartEntry[] };
        apple?: { source: string; entries: ChartEntry[] };
        errors?: { spotify?: string; apple?: string };
      };
      const weekLabel = data.weekLabel || "MINGGU INI";

      if (source === "both") {
        const sp = (data.spotify?.entries || []).slice(0, 5);
        const ap = (data.apple?.entries || []).slice(0, 5);
        const nextErrors = data.errors || {};
        setChartErrors(nextErrors);
        if (!res.ok || (sp.length === 0 && ap.length === 0)) {
          notifyFeedback(
            false,
            nextErrors.spotify || nextErrors.apple || data.error || "Gagal tarik chart mingguan."
          );
          return;
        }
        const nextSlides: ChartSlideDraft[] = [];
        if (sp.length > 0) {
          nextSlides.push({
            id: "chart-spotify",
            sourceLabel: "Spotify",
            chartTitle: "TOP 5 LAGU INDONESIA",
            chartSubtitle: `SPOTIFY ID • ${weekLabel}`,
            chartEntries: sp,
          });
        }
        if (ap.length > 0) {
          nextSlides.push({
            id: "chart-apple",
            sourceLabel: "Apple Music",
            chartTitle: "TOP 5 LAGU INDONESIA",
            chartSubtitle: `APPLE MUSIC ID • ${weekLabel}`,
            chartEntries: ap,
          });
        }
        const caption = buildWeeklyChartCaption(nextSlides, weekLabel);
        lastChartIndexRef.current = 0;
        setChartSlides(nextSlides);
        setActiveChartIndex(0);
        setChartFetchedAt(data.fetchedAt || new Date().toISOString());
        setChartWeekLabel(weekLabel);
        setCaptionsByFormat((prev) => ({ ...prev, chart: caption }));
        setCaptionDirtyByFormat((prev) => ({ ...prev, chart: false }));
        const first = nextSlides[0];
        setDraft((prev) => ({
          ...prev,
          template: "chart",
          chartTitle: first.chartTitle,
          chartSubtitle: first.chartSubtitle,
          chartEntries: first.chartEntries,
          ...(prev.template === "chart" ? { caption } : {}),
        }));
        if (nextErrors.spotify) {
          notifyFeedback(
            false,
            `${nextErrors.spotify} — hanya slide Apple Music yang dimuat.`
          );
        } else if (nextErrors.apple) {
          notifyFeedback(
            false,
            `${nextErrors.apple} — hanya slide Spotify yang dimuat.`
          );
        } else {
          notifyFeedback(
            true,
            `Top 5 Mingguan (${nextSlides.length} slide: Spotify + Apple Music) siap.`
          );
        }
        return;
      }

      if (!res.ok || !Array.isArray(data.entries) || data.entries.length === 0) {
        const errMsg =
          data.error ||
          (source === "spotify"
            ? "Sumber Spotify tidak terbaca"
            : `Gagal tarik chart ${source.toUpperCase()}.`);
        setChartErrors((prev) => ({ ...prev, [source]: errMsg }));
        notifyFeedback(false, errMsg);
        return;
      }
      setChartErrors((prev) => {
        const copy = { ...prev };
        delete copy[source];
        return copy;
      });
      setChartFetchedAt(data.fetchedAt || new Date().toISOString());
      setChartWeekLabel(weekLabel);

      const entries = data.entries.slice(0, 5);
      const slideObj: ChartSlideDraft = {
        id: source === "spotify" ? "chart-spotify" : "chart-apple",
        sourceLabel: source === "spotify" ? "Spotify" : "Apple Music",
        chartTitle: draft.chartTitle || "TOP 5 LAGU INDONESIA",
        chartSubtitle: `${source === "spotify" ? "SPOTIFY ID" : "APPLE MUSIC ID"} • ${weekLabel}`,
        chartEntries: entries,
      };
      const targetIdx = (
        chartSlides.length >= 2 ? (source === "spotify" ? 0 : 1) : 0
      ) as 0 | 1;
      const updatedSlides =
        chartSlides.length >= 2
          ? chartSlides.map((s, i) => (i === targetIdx ? slideObj : s))
          : [slideObj];
      const caption = buildWeeklyChartCaption(updatedSlides, weekLabel);
      lastChartIndexRef.current = targetIdx;
      setChartSlides(updatedSlides);
      setActiveChartIndex(targetIdx);
      setCaptionsByFormat((prev) => ({ ...prev, chart: caption }));
      setCaptionDirtyByFormat((prev) => ({ ...prev, chart: false }));
      setDraft((prev) => ({
        ...prev,
        template: "chart",
        chartTitle: slideObj.chartTitle,
        chartSubtitle: slideObj.chartSubtitle,
        chartEntries: entries,
        ...(prev.template === "chart" ? { caption } : {}),
      }));
    } finally {
      setLoadingTop5Chart(false);
    }
  };

  const handleBuildReleaseCarouselCaption = () => {
    const contentSlides = isEventTemplate
      ? multiSlides.filter((s) => !s.eventIsCover)
      : multiSlides;
    const lines = contentSlides.map((s, i) => {
      const mainText = isEventTemplate
        ? [s.eventTitle || s.title, s.eventDateCity].filter(Boolean).join(" — ")
        : s.releaseLead.replace(/\*\*/g, "").replace(/\*/g, "").trim() || s.title;
      const tags = parseIgTagList(s.igTag)
        .map((u) => `@${u}`)
        .join(" ");
      return `${i + 1}. ${mainText}${tags ? ` (${tags})` : ""}`;
    });
    const caption = isEventTemplate
      ? [
          `🎟️ WEEKLY GIGS! Agenda Event Minggu Ini (${contentSlides.length} Acara Pilihan):`,
          "",
          ...lines,
          "",
          "Geser untuk cek venue, jadwal & info tiket selengkapnya! Follow @nawaknow",
          "",
          "#Nawaknow #WeeklyGigs #AgendaKonser #GigsIndonesia #InfoKonser",
        ].join("\n")
      : [
          `🔥 NAWRELEASE! Minggu Ini (${contentSlides.length} Rilisan Pilihan):`,
          "",
          ...lines,
          "",
          "Geser untuk cek rilisan lengkapnya! Follow @nawaknow",
          "",
          "#Nawaknow #NawRELEASE #RilisanTerbaru #MusikIndonesia #NewMusic",
        ].join("\n");
    const targetTpl: StudioTemplate = isEventTemplate ? "event" : "release";
    setCaptionsByFormat((prev) => ({ ...prev, [targetTpl]: caption }));
    setCaptionDirtyByFormat((prev) => ({ ...prev, [targetTpl]: false }));
    setDraft((prev) => ({ ...prev, caption }));
    notifyFeedback(
      true,
      `Caption dirangkum dari ${contentSlides.length} slide (cek tab Caption).`
    );
  };

  const handleSelectArticle = (item: MusicFeedItem) => {
    setSelectedId(item.id);
    const nextDraft = buildDraftFromArticle(item);
    if (draft.template === "event") {
      const currentSlide = eventSlides[activeEventIndex];
      if (currentSlide?.eventIsCover) {
        setDraft((prev) => ({ ...prev, imageUrl: item.imageUrl || prev.imageUrl }));
      } else {
        const updatedSlide = {
          ...toReleaseSlide(nextDraft, item),
          eventIsCover: false,
        };
        setEventSlides((prev) =>
          prev.map((s, idx) => (idx === activeEventIndex ? updatedSlide : s))
        );
        setDraft((prev) => ({
          ...applyReleaseSlideToDraft(prev, updatedSlide),
          template: "event",
        }));
      }
      return;
    }

    const activeTpl = draft.template;
    const isManualDirty =
      Boolean(captionDirtyByFormat[activeTpl]) &&
      draft.caption.trim().length > 0 &&
      nextDraft.caption !== draft.caption;

    if (isManualDirty) {
      setDraft({ ...nextDraft, template: activeTpl, caption: draft.caption });
      setConfirmDialog({
        title: "Ganti caption dengan artikel baru?",
        description: `Caption di format ini sudah diedit manual. Ganti dengan caption otomatis dari "${item.title}"?`,
        confirmLabel: "Ganti caption",
        onConfirm: () => {
          setCaptionsByFormat((prev) => ({
            ...prev,
            [activeTpl]: nextDraft.caption,
          }));
          setCaptionDirtyByFormat((prev) => ({
            ...prev,
            [activeTpl]: false,
          }));
          setDraft((prev) => ({ ...prev, caption: nextDraft.caption }));
        },
      });
    } else {
      setCaptionsByFormat((prev) => ({
        ...prev,
        [activeTpl]: nextDraft.caption,
      }));
      setCaptionDirtyByFormat((prev) => ({ ...prev, [activeTpl]: false }));
      setDraft({ ...nextDraft, template: activeTpl });
    }
    setReleaseSlides((prev) =>
      prev.map((slide, idx) =>
        idx === activeReleaseIndex ? toReleaseSlide(nextDraft, item) : slide
      )
    );
    setPalette(suggestPresetForCategory(item.category));

    if (item.url && /^https?:\/\//i.test(item.url)) {
      const clickedId = item.id;
      const baseImgKey = (item.imageUrl || "").split("?")[0];
      void fetch(
        `/api/studio/article-images?url=${encodeURIComponent(item.url)}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { images?: string[] } | null) => {
          if (!data?.images || data.images.length === 0) return;
          const extras = data.images.filter(
            (u) => u.split("?")[0] !== baseImgKey
          );
          if (extras.length === 0) return;
          setDraft((prev) => {
            if (prev.coverHeadline !== item.title) return prev;
            return {
              ...prev,
              secondaryImageUrl: extras[0] || prev.secondaryImageUrl,
              thirdImageUrl: extras[1] || extras[0] || prev.thirdImageUrl,
            };
          });
          void clickedId;
        })
        .catch(() => {
          // ignore background image scrape failures
        });
    }
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "imageUrl" | "secondaryImageUrl" | "thirdImageUrl"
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
          ...(field === "imageUrl" && !prev.thirdImageUrl
            ? { thirdImageUrl: reader.result as string }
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
      if (autoReelsCaption) {
        setCaptionsByFormat((prev) => ({ ...prev, reels: autoReelsCaption }));
        setCaptionDirtyByFormat((prev) => ({ ...prev, reels: false }));
      }
      setDraft((prev) => ({
        ...prev,
        ...(formattedHook ? { reelsHook: formattedHook } : {}),
        ...(data.uploaderHandle
          ? { videoCredit: `Video: ${data.uploaderHandle}` }
          : {}),
        ...(autoReelsCaption && prev.template === "reels"
          ? { caption: autoReelsCaption }
          : {}),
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

  const handleSearchEvents = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? eventSearchQuery).trim();
    if (!q) return;
    if (overrideQuery !== undefined) setEventSearchQuery(overrideQuery);
    setSearchingEvents(true);
    setEventSearchError("");
    try {
      const res = await fetch(
        `/api/studio/search-events?q=${encodeURIComponent(q)}`
      );
      const data = (await res.json()) as {
        items?: EventSearchItem[];
        sourceMode?: "cse" | "rss";
        error?: string;
      };
      if (!res.ok || !data.items) {
        setEventSearchError(data.error || "Gagal mencari agenda event.");
        return;
      }
      setEventSearchResults(data.items);
      setEventSearchMode(data.sourceMode || "");
    } catch {
      setEventSearchError("Gagal menghubungi server studio.");
    } finally {
      setSearchingEvents(false);
    }
  };

  const handleAddSearchedEventToCarousel = (item: EventSearchItem) => {
    if (eventSlides.length >= 10) return;
    const nextSlide: ReleaseSlideDraft = {
      id: `evt-${item.id}-${eventSlides.length}`,
      title: item.title,
      imageUrl: item.imageUrl || "",
      secondaryImageUrl: "",
      releaseLead: "",
      releaseBlurb: "",
      eventIsCover: false,
      eventTitle: item.title.replace(/\s*[-–|]\s*[^-–|]+$/, "").trim(),
      eventDateCity: "AGENDA MINGGU INI • INDONESIA",
      eventMeta: item.snippet || `Sumber: ${item.source}`,
      eventBlurb: draft.eventBlurb,
      photoX: 0.5,
      photoY: 0.35,
      photoZoom: 1,
      textSizeScale: 1,
      textOffsetX: 0,
      textOffsetY: 0,
    };
    const nextIndex = eventSlides.length;
    setEventSlides((prev) => [...prev, nextSlide]);
    setActiveEventIndex(nextIndex);
    setDraft((prev) => ({
      ...applyReleaseSlideToDraft(prev, nextSlide),
      template: "event",
    }));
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

  const markArticleDone = (id: string, tpl: StudioTemplate = draft.template) => {
    if (!id) return;
    setDoneByFormat((prev) => {
      const current = prev[tpl] || [];
      if (current.includes(id)) return prev;
      const nextList = [...current, id];
      try {
        localStorage.setItem(
          `nawa-studio-done-v2-${tpl}`,
          JSON.stringify(nextList)
        );
      } catch {
        // ignore
      }
      return { ...prev, [tpl]: nextList };
    });
  };

  const unmarkArticlesDone = (ids: string[], tpl: StudioTemplate) => {
    if (ids.length === 0) return;
    const removeSet = new Set(ids);
    setDoneByFormat((prev) => {
      const current = prev[tpl] || [];
      const nextList = current.filter((item) => !removeSet.has(item));
      try {
        localStorage.setItem(
          `nawa-studio-done-v2-${tpl}`,
          JSON.stringify(nextList)
        );
      } catch {
        // ignore
      }
      return { ...prev, [tpl]: nextList };
    });
  };

  const toggleArticleDone = (id: string) => {
    if (!id) return;
    const tpl = draft.template;
    setDoneByFormat((prev) => {
      const current = prev[tpl] || [];
      const nextList = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      try {
        localStorage.setItem(
          `nawa-studio-done-v2-${tpl}`,
          JSON.stringify(nextList)
        );
      } catch {
        // ignore
      }
      return { ...prev, [tpl]: nextList };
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
      if (data.caption) {
        setCaptionsByFormat((prev) => ({
          ...prev,
          [draft.template]: data.caption!,
        }));
        setCaptionDirtyByFormat((prev) => ({
          ...prev,
          [draft.template]: false,
        }));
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
      notifyFeedback(true, "Copy AI berhasil diperbarui.");
    } catch {
      setAiError("Gagal menghubungi server AI Studio.");
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleDownloadCarouselAll = () => {
    const slideCount = draft.carouselSlideCount ?? 2;
    const slug = (draft.coverHeadline || "nawaknow")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 36);
    if (slide1Ref.current) {
      downloadCanvasPng(slide1Ref.current, `${slug}-slide-1.png`);
    }
    if (slideCount >= 2 && slide2Ref.current) {
      downloadCanvasPng(slide2Ref.current, `${slug}-slide-2.png`);
    }
    if (slideCount === 3 && slide3Ref.current) {
      downloadCanvasPng(slide3Ref.current, `${slug}-slide-3.png`);
    }
    notifyFeedback(true, `${slideCount} slide PNG berhasil diunduh.`);
  };

  const handleDownloadReelsTransparentPng = async () => {
    const offscreen = document.createElement("canvas");
    await renderReelsCanvas(offscreen, draft, palette, { transparent: true });
    const slug = (draft.reelsHook || "nawaknow-reels")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 36);
    downloadCanvasPng(offscreen, `${slug}-hook-overlay.png`);
    notifyFeedback(true, "PNG transparan berhasil diunduh.");
  };

  const handleRefreshFeed = async (includeRadar = false) => {
    setRefreshingFeed(true);
    try {
      const res = await fetch(
        `/api/studio/articles${includeRadar ? "?includeRadar=1" : ""}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        notifyFeedback(false, `Gagal memuat artikel (HTTP ${res.status}).`);
        return;
      }
      const data = (await res.json()) as { articles?: MusicFeedItem[] };
      if (data.articles && data.articles.length > 0) {
        setFeedArticles(data.articles);
        notifyFeedback(
          true,
          includeRadar
            ? `Feed + Radar diperbarui (${data.articles.length} artikel).`
            : `Feed diperbarui (${data.articles.length} artikel).`
        );
      } else {
        notifyFeedback(false, "Feed kosong, tidak ada artikel baru.");
      }
    } catch {
      notifyFeedback(false, "Gagal menghubungi server artikel.");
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
    } catch (err) {
      console.error("[studio] video export failed:", err);
      alert("Gagal render video. Pastikan format video didukung browser (MP4/WebM).");
    } finally {
      setRenderProgress(null);
    }
  };

  const fetchScheduleQueue = async () => {
    setLoadingScheduleQueue(true);
    try {
      const res = await fetch("/api/social/schedule", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        items?: ScheduledPostItem[];
      };
      if (typeof data.configured === "boolean") {
        setScheduleConfigured(data.configured);
      }
      if (Array.isArray(data.items)) {
        setScheduleQueue(data.items);
      }
    } catch {
      // ignore background queue load error
    } finally {
      setLoadingScheduleQueue(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/social/schedule", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            configured?: boolean;
            items?: ScheduledPostItem[];
          } | null
        ) => {
          if (!active || !data) return;
          if (typeof data.configured === "boolean") {
            setScheduleConfigured(data.configured);
          }
          if (Array.isArray(data.items)) {
            setScheduleQueue(data.items);
          }
        }
      )
      .catch(() => {
        // ignore background queue load error
      });
    return () => {
      active = false;
    };
  }, []);

  const flushDraftStorage = () => {
    try {
      localStorage.setItem(
        "nawa-studio-draft-v1",
        JSON.stringify({
          selectedId,
          draft,
          releaseSlides,
          activeReleaseIndex,
          paletteId: palette.id,
          captionsByFormat,
          captionDirtyByFormat,
        })
      );
    } catch {
      // ignore quota errors
    }
  };

  useEffect(() => {
    const onBeforeUnload = () => {
      if (hydratedStorageRef.current) flushDraftStorage();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  });

  const uploadMedia = async (pathname: string, blob: Blob) => {
    if (dryRun) {
      const res = await fetch("/api/social/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRunFilename: pathname }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Gagal simulasi upload media.");
      }
      return { url: data.url };
    }
    return upload(pathname, blob, {
      access: "public",
      handleUploadUrl: "/api/social/upload",
      multipart: blob.size > 15 * 1024 * 1024,
    });
  };

  const prepareInstagramPublishBody = async (): Promise<
    Record<string, unknown>
  > => {
    const activeCaption = captionsByFormat[draft.template] ?? draft.caption;
    if (draft.template === "carousel") {
      const slideCount = draft.carouselSlideCount ?? 2;
      if (
        !slide1Ref.current ||
        (slideCount >= 2 && !slide2Ref.current) ||
        (slideCount === 3 && !slide3Ref.current)
      ) {
        throw new Error("Canvas carousel belum siap.");
      }
      setIgPostStatus(
        slideCount === 1
          ? "Mengupload slide 1..."
          : slideCount === 3
            ? "Mengupload slide 1, 2 & 3..."
            : "Mengupload slide 1 & 2..."
      );
      const blobs = await Promise.all([
        canvasToJpegBlob(slide1Ref.current),
        ...(slideCount >= 2 && slide2Ref.current
          ? [canvasToJpegBlob(slide2Ref.current)]
          : []),
        ...(slideCount === 3 && slide3Ref.current
          ? [canvasToJpegBlob(slide3Ref.current)]
          : []),
      ]);
      if (blobs.some((b) => !b)) {
        throw new Error("Gagal merender slide.");
      }

      const ts = Date.now();
      const uploads = await Promise.all(
        blobs.map((b, idx) =>
          uploadMedia(`ig-studio/${ts}-slide-${idx + 1}.jpg`, b!)
        )
      );
      return slideCount === 1
        ? {
            type: "image",
            imageUrl: uploads[0].url,
            caption: activeCaption,
          }
        : {
            type: "carousel",
            imageUrls: uploads.map((u) => u.url),
            caption: activeCaption,
          };
    }

    if (draft.template === "release" || draft.template === "event") {
      const isEventMode = draft.template === "event";
      if (multiSlides.length <= 1) {
        if (!releaseRef.current) {
          throw new Error("Canvas belum siap.");
        }
        setIgPostStatus(
          isEventMode
            ? "Mengupload poster event..."
            : "Mengupload cover release..."
        );
        const blob = await canvasToJpegBlob(releaseRef.current);
        if (!blob) throw new Error("Gagal merender gambar.");

        const uploaded = await uploadMedia(
          `ig-studio/${Date.now()}-${isEventMode ? "event" : "release"}.jpg`,
          blob
        );
        const singleTags = parseIgTagList(multiSlides[0]?.igTag);
        return {
          type: "image",
          imageUrl: uploaded.url,
          caption: activeCaption,
          ...(singleTags.length > 0 ? { userTags: singleTags } : {}),
        };
      }

      const ts = Date.now();
      const uploadedUrls: string[] = [];
      for (let i = 0; i < multiSlides.length; i++) {
        setIgPostStatus(
          `Merender & upload slide ${i + 1}/${multiSlides.length}...`
        );
        const slideCanvas = document.createElement("canvas");
        const slideDraft = applyReleaseSlideToDraft(draft, multiSlides[i]);
        if (isEventMode) {
          await renderEventSlide(slideCanvas, slideDraft, palette);
        } else {
          await renderReleaseSlide(slideCanvas, slideDraft, palette);
        }
        const blob = await canvasToJpegBlob(slideCanvas);
        if (!blob) {
          throw new Error(`Gagal merender slide ${i + 1}.`);
        }
        const uploaded = await uploadMedia(
          `ig-studio/${ts}-${isEventMode ? "event" : "release"}-${i + 1}.jpg`,
          blob
        );
        uploadedUrls.push(uploaded.url);
      }
      const slideTags = multiSlides.map((s) => parseIgTagList(s.igTag));
      return {
        type: "carousel",
        imageUrls: uploadedUrls,
        caption: activeCaption,
        ...(slideTags.some((t) => t.length > 0) ? { slideTags } : {}),
      };
    }

    if (draft.template === "chart") {
      if (chartSlides.length > 1) {
        const uploadedUrls: string[] = [];
        const ts = Date.now();
        for (let i = 0; i < chartSlides.length; i++) {
          setIgPostStatus(
            `Mengupload chart slide ${i + 1}/${chartSlides.length} (${chartSlides[i].sourceLabel})...`
          );
          const c = document.createElement("canvas");
          const s = chartSlides[i];
          await renderChartSlide(
            c,
            {
              ...draft,
              template: "chart",
              chartTitle: s.chartTitle,
              chartSubtitle: s.chartSubtitle,
              chartEntries: s.chartEntries,
            },
            palette
          );
          const blob = await canvasToJpegBlob(c);
          if (!blob) throw new Error(`Gagal merender chart slide ${i + 1}.`);
          const uploaded = await uploadMedia(
            `ig-studio/${ts}-chart-${i + 1}.jpg`,
            blob
          );
          uploadedUrls.push(uploaded.url);
        }
        return {
          type: "carousel",
          imageUrls: uploadedUrls,
          caption: activeCaption,
        };
      }
      if (!releaseRef.current) {
        throw new Error("Canvas chart belum siap.");
      }
      setIgPostStatus("Mengupload poster Top 5 Chart...");
      const blob = await canvasToJpegBlob(releaseRef.current);
      if (!blob) throw new Error("Gagal merender poster chart.");

      const uploaded = await uploadMedia(
        `ig-studio/${Date.now()}-chart.jpg`,
        blob
      );
      return {
        type: "image",
        imageUrl: uploaded.url,
        caption: activeCaption,
      };
    }

    if (draft.template === "quote") {
      if (!releaseRef.current) {
        throw new Error("Canvas quote belum siap.");
      }
      setIgPostStatus("Mengupload quote...");
      const blob = await canvasToJpegBlob(releaseRef.current);
      if (!blob) throw new Error("Gagal merender gambar quote.");

      const uploaded = await uploadMedia(
        `ig-studio/${Date.now()}-quote.jpg`,
        blob
      );
      return {
        type: "image",
        imageUrl: uploaded.url,
        caption: activeCaption,
      };
    }

    if (!videoFileUrl) {
      throw new Error("Pilih atau import video terlebih dahulu untuk Reels.");
    }
    setIgPostStatus("Merender video Reels...");
    const rendered = await renderReelsVideoBlob();
    setRenderProgress(null);
    if (!rendered) throw new Error("Gagal merender video Reels.");

    setIgPostStatus("Mengupload video Reels...");
    const uploaded = await uploadMedia(
      `ig-studio/${Date.now()}-reels.${rendered.ext}`,
      rendered.blob
    );
    return {
      type: "reel",
      videoUrl: uploaded.url,
      caption: activeCaption,
    };
  };

  const markCurrentSelectionDone = () => {
    if (
      (draft.template === "release" || draft.template === "event") &&
      multiSlides.length > 1
    ) {
      multiSlides.forEach((s) => {
        if (s.articleId) markArticleDone(s.articleId);
      });
    } else {
      markArticleDone(selectedId);
    }
  };

  const handlePostToInstagram = async (retryOnly?: "instagram" | "facebook") => {
    if (postingLockRef.current || postingIg) return;
    postingLockRef.current = true;
    flushDraftStorage();
    setPostingIg(true);
    setIgPostResult(null);
    if (!retryOnly) {
      setPostTargetResults(null);
    }

    const useIg = retryOnly ? retryOnly === "instagram" : targetInstagram;
    const useFb = retryOnly ? retryOnly === "facebook" : targetFacebook;

    try {
      const body =
        retryOnly && postTargetResults?.lastBody
          ? { ...postTargetResults.lastBody, caption: draft.caption }
          : await prepareInstagramPublishBody();

      setIgPostStatus(
        useIg && useFb
          ? "Mempublikasikan ke IG & FB Page..."
          : useFb
            ? "Mempublikasikan ke Facebook Page..."
            : "Mempublikasikan ke @nawaknow..."
      );
      const res = await fetch("/api/social/instagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...body,
          alsoPostToFacebook: useFb,
          targets: { instagram: useIg, facebook: useFb },
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        mediaId?: string;
        igOk?: boolean;
        igError?: string;
        fbOk?: boolean;
        fbPostId?: string;
        fbError?: string;
        error?: string;
      };

      const igSucceeded = useIg && (data.igOk ?? (res.ok && data.ok === true));
      const fbSucceeded = useFb && data.fbOk === true;

      const nextTargetResults = {
        instagram: useIg
          ? igSucceeded
            ? {
                ok: true,
                message: `@nawaknow (ID: ${data.mediaId || "-"})`,
              }
            : {
                ok: false,
                message:
                  data.igError ||
                  data.error ||
                  "Gagal mempublikasikan ke Instagram.",
              }
          : postTargetResults?.instagram,
        facebook: useFb
          ? fbSucceeded
            ? {
                ok: true,
                message: `Facebook Page (ID: ${data.fbPostId || "-"})`,
              }
            : {
                ok: false,
                message:
                  data.fbError ||
                  data.error ||
                  "Gagal mempublikasikan ke Facebook Page.",
              }
          : postTargetResults?.facebook,
        lastBody: body,
      };
      setPostTargetResults(nextTargetResults);

      if (!res.ok || (!igSucceeded && !fbSucceeded)) {
        throw new Error(
          data.igError ||
            data.fbError ||
            data.error ||
            "Gagal mempublikasikan."
        );
      }

      if (igSucceeded || fbSucceeded) {
        markCurrentSelectionDone();
      }

      const allSucceeded =
        (!useIg || igSucceeded) && (!useFb || fbSucceeded);
      let summaryMessage = "";
      if (useIg && useFb) {
        if (allSucceeded) {
          summaryMessage = `Berhasil tayang di @nawaknow (ID: ${data.mediaId || "-"}) & FB Page (ID: ${data.fbPostId || "-"})!`;
        } else if (igSucceeded && !fbSucceeded) {
          summaryMessage = `Tayang di @nawaknow, tapi FB Page gagal: ${data.fbError || "cek permission FB Page."}`;
        } else if (!igSucceeded && fbSucceeded) {
          summaryMessage = `Tayang di FB Page, tapi Instagram gagal: ${data.igError || "cek akun Instagram."}`;
        }
      } else if (useIg) {
        summaryMessage = `Berhasil tayang di @nawaknow (ID: ${data.mediaId || "-"})!`;
      } else if (useFb) {
        summaryMessage = `Berhasil tayang di FB Page (ID: ${data.fbPostId || "-"})!`;
      }

      setIgPostResult({
        ok: allSucceeded,
        message: summaryMessage,
      });
    } catch (err) {
      setIgPostResult({
        ok: false,
        message:
          err instanceof Error ? err.message : "Gagal posting ke media sosial.",
      });
    } finally {
      postingLockRef.current = false;
      setPostingIg(false);
      setIgPostStatus("");
      setRenderProgress(null);
    }
  };

  const handleScheduleToQueue = async () => {
    if (postingIg) return;
    if (!scheduledAtInput) {
      setIgPostResult({
        ok: false,
        message: "Pilih tanggal dan jam tayang terlebih dahulu.",
      });
      return;
    }
    const targetDate = new Date(scheduledAtInput);
    if (Number.isNaN(targetDate.getTime()) || targetDate.getTime() < Date.now()) {
      setIgPostResult({
        ok: false,
        message: "Waktu jadwal harus di masa depan.",
      });
      return;
    }

    setPostingIg(true);
    setIgPostResult(null);

    try {
      const body = await prepareInstagramPublishBody();
      setIgPostStatus("Menyimpan ke antrean SocialQueue...");
      const rawCaption = typeof body.caption === "string" ? body.caption : "";
      const firstCaptionLine =
        rawCaption
          .split(/\r?\n/)
          .map((l) => l.trim())
          .find(Boolean) || "";
      const templateTitleMap: Record<StudioTemplate, string> = {
        carousel: draft.coverHeadline || "",
        release: draft.releaseLead || "",
        event: draft.eventTitle || "",
        chart: firstCaptionLine || "Top 5 Indonesia",
        quote: draft.quoteText || "",
        reels: draft.reelsHook || "",
      };
      const title =
        templateTitleMap[draft.template].trim() ||
        firstCaptionLine ||
        "Post Studio";

      const res = await fetch("/api/social/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduledAt: targetDate.toISOString(),
          title: title.slice(0, 80),
          template: draft.template,
          payload: { ...body, alsoPostToFacebook },
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        id?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menjadwalkan posting.");
      }

      const scheduledIds =
        (draft.template === "release" || draft.template === "event") &&
        multiSlides.length > 1
          ? multiSlides
              .map((s) => s.articleId)
              .filter((v): v is string => Boolean(v))
          : selectedId
            ? [selectedId]
            : [];
      if (data.id && scheduledIds.length > 0) {
        setScheduleArticleMap((prev) => {
          const next = {
            ...prev,
            [data.id!]: { template: draft.template, articleIds: scheduledIds },
          };
          try {
            localStorage.setItem(
              "nawa-studio-schedule-articles-v1",
              JSON.stringify(next)
            );
          } catch {
            // ignore
          }
          return next;
        });
      }

      markCurrentSelectionDone();
      setScheduleOpen(false);
      await fetchScheduleQueue();
      const formatted = targetDate.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      setIgPostResult({
        ok: true,
        message: `Masuk antrean! Akan otomatis tayang pada ${formatted} WIB.`,
      });
    } catch (err) {
      setIgPostResult({
        ok: false,
        message:
          err instanceof Error ? err.message : "Gagal menjadwalkan posting.",
      });
    } finally {
      postingLockRef.current = false;
      setPostingIg(false);
      setIgPostStatus("");
      setRenderProgress(null);
    }
  };

  const handleCancelScheduled = async (id: string) => {
    if (cancellingId) return;
    setCancellingId(id);
    try {
      const res = await fetch(
        `/api/social/schedule?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const entry = scheduleArticleMap[id];
        if (entry) {
          unmarkArticlesDone(entry.articleIds, entry.template);
          setScheduleArticleMap((prev) => {
            const next = { ...prev };
            delete next[id];
            try {
              localStorage.setItem(
                "nawa-studio-schedule-articles-v1",
                JSON.stringify(next)
              );
            } catch {
              // ignore
            }
            return next;
          });
        }
        await fetchScheduleQueue();
      }
    } finally {
      setCancellingId(null);
    }
  };

  const toLocalDateTimeInput = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const applySchedulePreset = (
    mode: "plus1h" | "plus3h" | "tmr12" | "tmr19" | "sun19"
  ) => {
    const d = new Date();
    if (mode === "plus1h") {
      d.setHours(d.getHours() + 1, 0, 0, 0);
    } else if (mode === "plus3h") {
      d.setHours(d.getHours() + 3, 0, 0, 0);
    } else if (mode === "sun19") {
      const daysUntilSun =
        d.getDay() === 0 && d.getHours() < 19 ? 0 : 7 - d.getDay() || 7;
      d.setDate(d.getDate() + daysUntilSun);
      d.setHours(19, 0, 0, 0);
    } else {
      d.setDate(d.getDate() + 1);
      d.setHours(mode === "tmr12" ? 12 : 19, 0, 0, 0);
    }
    setScheduledAtInput(toLocalDateTimeInput(d));
  };

  const smartFreeSlots = useMemo(() => {
    const occupied = scheduleQueue
      .filter((i) => i.status === "PENDING" || i.status === "POSTED")
      .map((i) => new Date(i.scheduledAt).getTime())
      .filter((t) => !Number.isNaN(t));

    const slots: { label: string; value: string }[] = [];
    for (let dayOffset = 0; dayOffset < 7 && slots.length < 3; dayOffset++) {
      for (const hour of [12, 19]) {
        const candidate = new Date(nowMs);
        candidate.setDate(candidate.getDate() + dayOffset);
        candidate.setHours(hour, 0, 0, 0);
        const ms = candidate.getTime();
        if (ms < nowMs + 15 * 60 * 1000) continue;
        const clash = occupied.some((t) => Math.abs(t - ms) < 90 * 60 * 1000);
        if (clash) continue;

        const dayLabel =
          dayOffset === 0
            ? "Hari ini"
            : dayOffset === 1
              ? "Besok"
              : candidate.toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                });
        slots.push({
          label: `${dayLabel} ${String(hour).padStart(2, "0")}:00`,
          value: toLocalDateTimeInput(candidate),
        });
        if (slots.length >= 3) break;
      }
    }
    return slots;
  }, [scheduleQueue, nowMs]);

  const scheduleConflictItem = useMemo(() => {
    if (!scheduledAtInput) return null;
    const targetMs = new Date(scheduledAtInput).getTime();
    if (Number.isNaN(targetMs)) return null;
    return (
      scheduleQueue.find((item) => {
        if (item.status !== "PENDING") return false;
        const ms = new Date(item.scheduledAt).getTime();
        return !Number.isNaN(ms) && Math.abs(ms - targetMs) < 60 * 60 * 1000;
      }) || null
    );
  }, [scheduledAtInput, scheduleQueue]);

  const handleCopyCaption = async () => {
    await navigator.clipboard.writeText(draft.caption);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 1800);
  };

  const focusEditorSection = (section: "text" | "caption" | "media" | "palette") => {
    setOpenSections((prev) => ({ ...prev, [section]: true }));
    requestAnimationFrame(() => {
      const target =
        section === "text"
          ? textSectionRef.current
          : section === "caption"
            ? captionSectionRef.current
            : section === "media"
              ? mediaSectionRef.current
              : paletteSectionRef.current;
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "nearest" });
      const field = target.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        "textarea, input[type='text']"
      );
      if (field) {
        field.focus({ preventScroll: true });
      }
    });
  };

  const handleCanvasElementClick = (_nx: number, ny: number) => {
    if (ny < 0.13) {
      focusEditorSection("palette");
      return;
    }
    const hasTopPhoto =
      (draft.template === "carousel" && activeCarouselSlide === 0) ||
      draft.template === "release" ||
      (draft.template === "event" && !draft.eventIsCover) ||
      draft.template === "quote";
    if (hasTopPhoto && ny >= 0.13 && ny <= 0.56) {
      focusEditorSection("media");
      return;
    }
    focusEditorSection("text");
  };

  return (
    <div className="min-h-screen bg-[#0C0F0A] text-[#F7FFF7] selection:bg-[#B9F005] selection:text-[#0C0F0A]">
      {/* Studio Top Bar — Swiss Broadcast Console */}
      <header className="sticky top-0 z-30 border-b border-white/15 bg-[#0C0F0A]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 border border-white/15 bg-[#11140E] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7FFF7]/80 transition hover:border-[#B9F005] hover:text-[#B9F005]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Web
            </Link>
            <div className="flex items-center gap-2.5 border-l border-white/10 pl-3">
              <span className="font-heading text-sm font-bold tracking-tight text-white">
                Nawaknow Studio
              </span>
              {dryRun && (
                <span className="inline-flex items-center gap-1 border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold tracking-wide text-amber-300">
                  MODE UJI — tidak ada yang dikirim
                </span>
              )}
              <button
                type="button"
                onClick={() => setShortcutHelpOpen(true)}
                title="Daftar shortcut keyboard (?)"
                aria-label="Daftar shortcut keyboard"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center bg-white/[0.06] text-white/75 transition hover:bg-white/15 hover:text-white"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
              {scheduleQueue.some((i) => i.status === "PENDING") && (
                <span className="inline-flex items-center gap-1 bg-[#B9F005]/15 px-2 py-0.5 text-[11px] font-medium text-[#B9F005]">
                  <CalendarClock className="h-3 w-3" />
                  {scheduleQueue.filter((i) => i.status === "PENDING").length} antrean
                </span>
              )}
            </div>
          </div>

          {/* Template Switcher (clean single-row, dimensions in tooltip) */}
          <div className="flex max-w-full items-center gap-1 overflow-x-auto bg-[#11140E] p-1">
            {TEMPLATE_OPTIONS.map((tpl) => {
              const active = draft.template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  title={`${tpl.label} (${tpl.size})`}
                  onClick={() => {
                    const usesArticles =
                      tpl.id === "carousel" ||
                      tpl.id === "release" ||
                      tpl.id === "event";
                    setArticlePanelOpen(usesArticles);
                    const nextCaptions = {
                      ...captionsByFormat,
                      [draft.template]: draft.caption,
                    };
                    setCaptionsByFormat(nextCaptions);
                    const nextCaption = nextCaptions[tpl.id] ?? "";
                    setDraft((prev) => {
                      if (tpl.id === "event") {
                        const s = eventSlides[activeEventIndex] || eventSlides[0];
                        return s
                          ? {
                              ...applyReleaseSlideToDraft(prev, s),
                              template: "event",
                              caption: nextCaption,
                            }
                          : { ...prev, template: "event", caption: nextCaption };
                      }
                      if (tpl.id === "release") {
                        const s = releaseSlides[activeReleaseIndex] || releaseSlides[0];
                        return s
                          ? {
                              ...applyReleaseSlideToDraft(prev, s),
                              template: "release",
                              caption: nextCaption,
                            }
                          : { ...prev, template: "release", caption: nextCaption };
                      }
                      if (tpl.id === "chart") {
                        if (chartSlides.length === 0) {
                          void loadTop5ChartData("both", false);
                          return { ...prev, template: "chart", caption: nextCaption };
                        }
                        const s = chartSlides[activeChartIndex] || chartSlides[0];
                        return {
                          ...prev,
                          template: "chart",
                          chartTitle: s.chartTitle,
                          chartSubtitle: s.chartSubtitle,
                          chartEntries: s.chartEntries,
                          caption: nextCaption,
                        };
                      }
                      return { ...prev, template: tpl.id, caption: nextCaption };
                    });
                  }}
                  className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B9F005] ${
                    active
                      ? "border-[#B9F005] bg-white/[0.08] text-white"
                      : "border-transparent text-white/70 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  {tpl.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1640px] px-4 py-3 sm:px-5">
        <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-84px)] lg:grid-cols-12 lg:overflow-hidden">
        {/* COL 1 (LEFT): Sumber Artikel — single panel border, collapsible for non-article formats */}
        <section
          className={`flex-col border border-white/10 bg-[#11140E] lg:col-span-3 lg:h-full lg:overflow-hidden ${
            articlePanelOpen ? "flex" : "hidden"
          }`}
        >
          <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
            <h2 className="whitespace-nowrap text-xs font-semibold text-white">
              Artikel ({filteredArticles.length})
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Tarik artikel terbaru dari Sheet"
                disabled={refreshingFeed}
                onClick={() => void handleRefreshFeed(false)}
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${refreshingFeed ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
              <button
                type="button"
                title="Tarik juga Apple Music ID Top Chart & Pitchfork/NME/Stereogum"
                disabled={refreshingFeed}
                onClick={() => void handleRefreshFeed(true)}
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                + Radar
              </button>
              <div className="relative">
                <button
                  type="button"
                  title="Opsi daftar artikel"
                  aria-label="Opsi daftar artikel"
                  onClick={() => setArticleMenuOpen((v) => !v)}
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center bg-white/[0.06] text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
                {articleMenuOpen && (
                  <div className="absolute right-0 top-full z-30 mt-1 w-48 bg-[#161A12] p-1 shadow-2xl ring-1 ring-white/10">
                    <button
                      type="button"
                      disabled={
                        statusFilter !== "pending" ||
                        filteredArticles.length === 0
                      }
                      onClick={() => {
                        setArticleMenuOpen(false);
                        const tplLabel =
                          TEMPLATE_OPTIONS.find((t) => t.id === draft.template)
                            ?.label || draft.template;
                        const count = filteredArticles.length;
                        const idsToMark = filteredArticles.map((a) => a.id);
                        setConfirmDialog({
                          title: "Tandai selesai massal",
                          description: `Tandai ${count} artikel yang tampil sebagai Selesai di format ${tplLabel}?`,
                          confirmLabel: `Tandai ${count} selesai`,
                          onConfirm: () => {
                            setDoneByFormat((prev) => {
                              const current = prev[draft.template] || [];
                              const nextList = Array.from(
                                new Set([...current, ...idsToMark])
                              );
                              try {
                                localStorage.setItem(
                                  `nawa-studio-done-v2-${draft.template}`,
                                  JSON.stringify(nextList)
                                );
                              } catch {
                                // ignore
                              }
                              return { ...prev, [draft.template]: nextList };
                            });
                            notifyFeedback(
                              true,
                              `${count} artikel ditandai selesai di ${tplLabel}.`
                            );
                          },
                        });
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 whitespace-nowrap px-2.5 py-1.5 text-left text-xs text-white/85 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Check className="h-3.5 w-3.5 text-white/75" />
                      <span>Tandai selesai ({filteredArticles.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setArticleMenuOpen(false);
                        setArticlePanelOpen(false);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 whitespace-nowrap px-2.5 py-1.5 text-left text-xs text-white/85 transition hover:bg-white/10 hover:text-white"
                    >
                      <PanelLeftClose className="h-3.5 w-3.5 text-white/75" />
                      <span>Ciutkan panel artikel</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col overflow-hidden p-4 pt-3">
            {/* Unified Filter Bar (filters only, single-line labels) */}
            <div className="mb-3 shrink-0 space-y-2">
              <div className="grid grid-cols-4 gap-1 bg-[#0C0F0A] p-1">
                {(
                  [
                    { id: "All", label: "Semua" },
                    { id: "News", label: "News" },
                    { id: "Releases", label: "Rilis" },
                    { id: "Gigs", label: "Gigs" },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`cursor-pointer whitespace-nowrap py-1 text-center text-[11px] font-medium transition ${
                      categoryFilter === cat.id
                        ? "bg-white/15 text-white"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-0.5 bg-[#0C0F0A] p-0.5">
                  {(
                    [
                      { id: "pending", label: "Belum" },
                      { id: "all", label: "Semua" },
                      { id: "done", label: "Selesai" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`cursor-pointer whitespace-nowrap px-2 py-1 text-[11px] font-medium transition ${
                        statusFilter === tab.id
                          ? "bg-[#B9F005] text-[#0C0F0A]"
                          : "text-white/70 hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="Filter rentang waktu"
                  value={dateFilter}
                  onChange={(e) =>
                    setDateFilter(e.target.value as "7d" | "30d" | "all")
                  }
                  className="cursor-pointer whitespace-nowrap bg-[#0C0F0A] px-2 py-1 text-[11px] font-medium text-white/80 focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                >
                  <option value="all">Semua waktu</option>
                  <option value="7d">7 hari</option>
                  <option value="30d">30 hari</option>
                </select>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-white/70" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul, artis, atau gigs..."
                  className="w-full bg-[#0C0F0A] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-white/65 focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                />
              </div>
            </div>

            <div className="min-h-[240px] flex-1 space-y-1 overflow-y-auto bg-[#0C0F0A] p-1.5 pb-4">
              {filteredArticles.length === 0 ? (
                <div className="flex h-full min-h-[200px] flex-col items-center justify-center px-4 py-8 text-center">
                  <Search className="mb-2.5 h-6 w-6 text-white/70" />
                  <p className="text-xs font-medium text-white/80">
                    Tidak ada artikel yang cocok
                  </p>
                  <p className="mt-1 text-[11px] text-white/70">
                    Ubah filter atau tarik data terbaru dari feed.
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter("All");
                        setStatusFilter("all");
                        setDateFilter("all");
                        setSearchQuery("");
                      }}
                      className="cursor-pointer bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                    >
                      Reset filter
                    </button>
                    <button
                      type="button"
                      disabled={refreshingFeed}
                      onClick={() => void handleRefreshFeed(false)}
                      className="inline-flex cursor-pointer items-center gap-1.5 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white/80 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${refreshingFeed ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </button>
                  </div>
                </div>
              ) : (
                filteredArticles.map((item) => {
                const isSelected = item.id === selectedId;
                const isDone = doneSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`group flex w-full items-start gap-2 border-l-2 p-2 transition ${
                      isSelected
                        ? "border-l-[#B9F005] bg-[#B9F005]/10"
                        : "border-l-transparent bg-transparent hover:bg-white/[0.04]"
                    } ${isDone && !isSelected ? "opacity-50" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectArticle(item)}
                      className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left"
                    >
                      {item.imageUrl && !brokenThumbIds[item.id] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt=""
                          onError={() =>
                            setBrokenThumbIds((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                          className="h-11 w-14 shrink-0 object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-11 w-14 shrink-0 items-center justify-center bg-white/[0.06] text-white/55"
                          title="Gambar tidak tersedia"
                        >
                          <ImageIcon className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs font-medium leading-snug text-white">
                          {item.title}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 truncate text-[11px] text-white/70">
                          {!isDone && (
                            <span
                              className="inline-block h-1.5 w-1.5 shrink-0 bg-white/60"
                              title="Belum dibuat"
                            />
                          )}
                          <span className="truncate">
                            {item.category}
                            {item.source &&
                            !item.source.toLowerCase().includes("redaksi nawaknow")
                              ? ` · ${item.source}`
                              : ""}
                            {item.publishedAt
                              ? ` · ${formatRelativeAge(item.publishedAt, nowMs)}`
                              : ""}
                          </span>
                        </p>
                      </div>
                    </button>
                    <div className="mt-0.5 flex shrink-0 items-center gap-1">
                      {(draft.template === "release" || draft.template === "event") && (
                        <button
                          type="button"
                          disabled={releaseSlides.length >= 10}
                          title="Tambahkan sebagai slide baru di carousel"
                          onClick={() => handleAddArticleToReleaseCarousel(item)}
                          className="inline-flex h-6 cursor-pointer items-center gap-0.5 bg-white/[0.08] px-1.5 text-[10px] font-medium text-white/85 opacity-0 transition hover:bg-white/20 hover:text-white focus-visible:opacity-100 group-hover:opacity-100 disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                          Slide
                        </button>
                      )}
                      {!isDone ? (
                        <button
                          type="button"
                          title="Tandai selesai"
                          onClick={() => toggleArticleDone(item.id)}
                          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center text-white/70 opacity-0 transition hover:text-[#B9F005] group-hover:opacity-100"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="Kembalikan ke belum dibuat"
                          onClick={() => toggleArticleDone(item.id)}
                          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center text-white/70 opacity-0 transition hover:text-white group-hover:opacity-100"
                        >
                          <RefreshCw className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
              )}
            </div>
          </div>
        </section>

        {/* COL 3 (RIGHT): Unified Scrollable Accordion Editor (Teks, Caption, Foto & Posisi, Palet) */}
        <section
          className={`flex flex-col border border-white/10 bg-[#11140E] lg:order-3 lg:h-full lg:overflow-hidden ${
            articlePanelOpen ? "lg:col-span-4" : "lg:col-span-5"
          }`}
        >
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-4">
            <h2 className="text-xs font-semibold text-white">Editor</h2>
            <span className="text-[11px] text-white/65">
              {draft.template === "carousel"
                ? `Slide ${activeCarouselSlide + 1}`
                : draft.template === "release" || draft.template === "event"
                  ? `Slide ${activeMultiIndex + 1}/${multiSlides.length}`
                  : TEMPLATE_OPTIONS.find((t) => t.id === draft.template)?.label}
            </span>
          </div>

          <div
            ref={editorScrollRef}
            className="flex-1 space-y-2 overflow-y-auto p-3 pb-8"
          >
            {/* SECTION 1: TEKS */}
            <div ref={textSectionRef} className="bg-[#151911]">
              <button
                type="button"
                onClick={() =>
                  setOpenSections((p) => ({ ...p, text: !p.text }))
                }
                className="flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left transition hover:bg-white/[0.04]"
              >
                <span className="text-xs font-semibold text-white">Teks</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-white/65 transition-transform ${
                    openSections.text ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openSections.text && (
                <div className="space-y-4 px-3 pb-3 pt-1">
                  <div className="relative flex items-center justify-between gap-2 bg-[#0C0F0A] px-3 py-2">
                    <span className="text-[11px] text-white/80">
                      Bantu tulis otomatis
                    </span>
                    <div className="flex items-center gap-2">
                      {aiApiKey.trim() ? (
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/75"
                          title="API Key tersimpan di browser"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#89B304]" />
                          Key siap
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/65"
                          title="API Key browser belum diisi"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
                          Key belum diatur
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAiKeyInput((v) => !v)}
                        className="cursor-pointer bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
                        title="Atur API Key Gemini / Groq / Clario"
                      >
                        Atur Key
                      </button>
                      <button
                        type="button"
                        disabled={generatingAi}
                        onClick={() => void handleGenerateAiCopy()}
                        className="inline-flex cursor-pointer items-center gap-1 bg-white/[0.1] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#B9F005] hover:text-[#0C0F0A] disabled:opacity-50"
                      >
                        {generatingAi ? (
                          <>
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Menulis...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3 w-3" />
                            AI Rewrite
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {showAiKeyInput && (
                    <div className="relative z-30">
                      <div className="absolute right-0 top-0 w-72 bg-[#0C0F0A] p-3 shadow-2xl ring-1 ring-white/20">
                        <div className="mb-1.5 flex items-center justify-between">
                          <label className="text-[11px] font-medium text-white/80">
                            API Key (Gemini / Groq / Clario)
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowAiKeyInput(false)}
                            className="cursor-pointer text-[11px] text-white/70 hover:text-white"
                          >
                            Tutup
                          </button>
                        </div>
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
                          placeholder="Tempel API key di sini..."
                          className="w-full bg-[#11140E] px-2.5 py-1.5 text-xs text-white placeholder:text-white/65 focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                        />
                      </div>
                    </div>
                  )}

                  {aiError && (
                    <p className="text-[11px] text-[#FF8E72]">{aiError}</p>
                  )}

                  <div className="space-y-4">

            {false && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PALETTE_PRESETS.map((preset) => {
                    const active = palette.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPalette(preset)}
                        className={`flex items-center gap-2 rounded-none border px-2.5 py-2 text-left text-xs transition ${
                          active
                            ? "border-[#B9F005] bg-[#B9F005]/10 text-white"
                            : "border-white/15 bg-[#0C0F0A] text-white/75 hover:border-white/25"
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

                <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-3">
                  <div>
                    <p className="mb-1.5 text-[11px] text-white/70">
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
                          className={`h-6 w-6 cursor-pointer rounded-none border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B9F005] ${
                            palette.primaryBg === c.hex
                              ? "border-white ring-2 ring-[#B9F005]"
                              : "border-white/25 hover:border-white/60"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] text-white/70">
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
                          className={`h-6 w-6 cursor-pointer rounded-none border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B9F005] ${
                            palette.slide2BodyBg === c.hex
                              ? "border-white ring-2 ring-[#B9F005]"
                              : "border-white/25 hover:border-white/60"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {false && (
              <div className="space-y-3 pt-1">
                {/* Image Uploaders */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-none border border-dashed border-white/20 bg-[#0C0F0A] px-3 py-2 text-xs text-white/80 transition hover:border-[#B9F005]">
                <ImagePlus className="h-4 w-4 text-[#B9F005]" />
                <span>Upload Foto Utama</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e, "imageUrl")}
                />
              </label>

              {draft.template === "carousel" && (draft.carouselSlideCount ?? 2) >= 2 && (
                <>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-none border border-dashed border-white/20 bg-[#0C0F0A] px-3 py-2 text-xs text-white/80 transition hover:border-[#B9F005]">
                    <ImagePlus className="h-4 w-4 text-[#FF8E72]" />
                    <span>Foto Slide 2 (Opsional)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e, "secondaryImageUrl")}
                    />
                  </label>
                  {draft.carouselSlideCount === 3 && (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-none border border-dashed border-white/20 bg-[#0C0F0A] px-3 py-2 text-xs text-white/80 transition hover:border-[#B9F005] sm:col-span-2">
                      <ImagePlus className="h-4 w-4 text-[#B9F005]" />
                      <span>Foto Slide 3 (Opsional — beda gambar)</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, "thirdImageUrl")}
                      />
                    </label>
                  )}
                </>
              )}
            </div>

            {/* Photo Framing Controls */}
            <div className="space-y-3 bg-[#0C0F0A] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white/85">
                  Posisi &amp; ukuran foto
                </span>
                <button
                  type="button"
                  disabled={
                    draft.photoX === 0.5 &&
                    draft.photoY === 0.35 &&
                    draft.photoZoom === 1
                  }
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      photoX: 0.5,
                      photoY: 0.35,
                      photoZoom: 1,
                    }))
                  }
                  className="cursor-pointer text-[11px] font-medium text-white/75 transition hover:text-[#B9F005] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Reset
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                  className="w-full accent-[#89B304]"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                  className="w-full accent-[#89B304]"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                  className="w-full accent-[#89B304]"
                />
              </div>
            </div>
            </div>

            {/* Text Position & Size Controls */}
            <div className="space-y-3 bg-[#0C0F0A] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white/85">
                  Posisi &amp; ukuran teks
                </span>
                <button
                  type="button"
                  disabled={
                    draft.textOffsetX === 0 &&
                    draft.textOffsetY === 0 &&
                    draft.textSizeScale === 1
                  }
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      textOffsetX: 0,
                      textOffsetY: 0,
                      textSizeScale: 1,
                    }))
                  }
                  className="cursor-pointer text-[11px] font-medium text-white/75 transition hover:text-[#B9F005] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Reset
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                    className="w-full accent-[#89B304]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[10px] text-white/70">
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
                    className="w-full accent-[#89B304]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[10px] text-white/70">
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
                    className="w-full accent-[#89B304]"
                  />
                </div>
              </div>
            </div>
              </div>
            )}

            {true && (
              <div className="space-y-4">
            {draft.template === "carousel" && (
              <>
                {(activeCarouselSlide === 0 || (draft.carouselSlideCount ?? 2) === 1) && (
                  <>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label className="text-xs font-medium text-white/85">
                          Headline Slide 1
                        </label>
                        <div className="flex items-center gap-2">
                          {draft.coverHeadline.length > 110 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  coverHeadline: summarizeToLimit(
                                    p.coverHeadline,
                                    110
                                  ),
                                }))
                              }
                              className="cursor-pointer bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/85 hover:bg-white/20"
                            >
                              Ringkas otomatis
                            </button>
                          )}
                          <span
                            className={`text-[11px] font-medium ${
                              draft.coverHeadline.length > 110
                                ? "text-[#FF8E72]"
                                : "text-white/65"
                            }`}
                          >
                            {draft.coverHeadline.length} / 110
                          </span>
                        </div>
                      </div>
                      <AutoResizeTextarea
                        rows={Math.max(2, Math.min(6, Math.ceil((draft.coverHeadline?.length || 20) / 42)))}
                        style={{ fieldSizing: "content" } as React.CSSProperties}
                        value={draft.coverHeadline}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, coverHeadline: e.target.value }))
                        }
                        className="w-full resize-none bg-[#0C0F0A] px-3 py-2 text-xs leading-relaxed text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-white/85">
                          Badge Kategori
                        </label>
                        <input
                          type="text"
                          value={draft.category}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, category: e.target.value }))
                          }
                          className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-white/85">
                          Label Sumber
                        </label>
                        <input
                          type="text"
                          value={draft.sourceLabel}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, sourceLabel: e.target.value }))
                          }
                          className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                        />
                      </div>
                    </div>

                    <div className="space-y-3 bg-[#0C0F0A] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-white/85">
                          Foto &amp; Palet Cover
                        </span>
                        <label className="inline-flex cursor-pointer items-center gap-1.5 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white/20">
                          <ImagePlus className="h-3.5 w-3.5 text-[#B9F005]" />
                          <span>Ganti Foto</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, "imageUrl")}
                          />
                        </label>
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] text-white/75">
                          <span>Posisi Vertikal Foto</span>
                          <span>{Math.round(draft.photoY * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={draft.photoY}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              photoY: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#89B304]"
                        />
                      </div>
                      <div>
                        <p className="mb-1.5 text-[11px] text-white/75">
                          Palet Warna
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {PALETTE_PRESETS.map((preset) => {
                            const active = palette.id === preset.id;
                            return (
                              <button
                                key={`quick-${preset.id}`}
                                type="button"
                                title={preset.name}
                                onClick={() => setPalette(preset)}
                                className={`flex h-7 cursor-pointer items-center gap-1.5 px-2 text-[11px] font-medium transition ${
                                  active
                                    ? "bg-white/15 text-white ring-1 ring-[#B9F005]"
                                    : "bg-[#11140E] text-white/75 hover:text-white"
                                }`}
                              >
                                <span className="flex shrink-0 -space-x-1">
                                  <span
                                    className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                                    style={{ backgroundColor: preset.primaryBg }}
                                  />
                                  <span
                                    className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                                    style={{ backgroundColor: preset.slide2BodyBg }}
                                  />
                                </span>
                                <span>{preset.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {activeCarouselSlide === 1 && (draft.carouselSlideCount ?? 2) >= 2 && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-white/85">
                        Subjudul Slide 2
                      </label>
                      <AutoResizeTextarea
                        rows={Math.max(1, Math.min(4, Math.ceil((draft.detailSubheading?.length || 16) / 42)))}
                        style={{ fieldSizing: "content" } as React.CSSProperties}
                        value={draft.detailSubheading}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            detailSubheading: e.target.value,
                          }))
                        }
                        className="w-full resize-none bg-[#0C0F0A] px-3 py-2 text-xs leading-relaxed text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-white/85">
                        Poin Bullet Slide 2 (1 baris = 1 poin)
                      </label>
                      <AutoResizeTextarea
                        rows={Math.max(4, Math.min(12, (draft.bulletsText?.split("\n").length || 3) + 1))}
                        style={{ fieldSizing: "content" } as React.CSSProperties}
                        value={draft.bulletsText}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, bulletsText: e.target.value }))
                        }
                        className="w-full resize-none bg-[#0C0F0A] px-3 py-2 text-xs leading-relaxed text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                      />
                    </div>

                    {(draft.carouselSlideCount ?? 2) === 2 && (
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-white/85">
                          Paragraf Bawah Slide 2
                        </label>
                        <AutoResizeTextarea
                          rows={Math.max(3, Math.min(8, Math.ceil((draft.bottomText?.length || 40) / 42)))}
                          style={{ fieldSizing: "content" } as React.CSSProperties}
                          value={draft.bottomText}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, bottomText: e.target.value }))
                          }
                          className="w-full resize-none bg-[#0C0F0A] px-3 py-2 text-xs leading-relaxed text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                        />
                      </div>
                    )}
                  </>
                )}

                {activeCarouselSlide === 2 && draft.carouselSlideCount === 3 && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-white/85">
                        Paragraf Detail Slide 3
                      </label>
                      <AutoResizeTextarea
                        rows={Math.max(4, Math.min(10, Math.ceil((draft.bottomText?.length || 60) / 42)))}
                        style={{ fieldSizing: "content" } as React.CSSProperties}
                        value={draft.bottomText}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, bottomText: e.target.value }))
                        }
                        className="w-full resize-none bg-[#0C0F0A] px-3 py-2 text-xs leading-relaxed text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-white/85">
                        Label Sumber
                      </label>
                      <input
                        type="text"
                        value={draft.sourceLabel}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, sourceLabel: e.target.value }))
                        }
                        className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                      />
                    </div>
                  </>
                )}
              </>
            )}

            {draft.template === "event" && (
              <>
                <div className="space-y-2 bg-[#0C0F0A] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-white">
                      Cari Agenda Konser / Gigs
                    </span>
                    <span className="text-[10px] text-white/70">
                      {eventSearchMode === "cse"
                        ? "Google Custom Search"
                        : "Google News RSS (Fallback)"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { label: "Jakarta", q: "konser gigs musik jakarta" },
                      { label: "Bandung", q: "konser gigs musik bandung" },
                      { label: "Yogya", q: "konser gigs musik yogyakarta" },
                      { label: "Festival", q: "festival musik indonesia lineup" },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => void handleSearchEvents(preset.q)}
                        className="rounded border border-white/15 px-2 py-0.5 text-[10px] font-medium text-white/75 transition hover:border-[#B9F005] hover:text-[#B9F005]"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={eventSearchQuery}
                      onChange={(e) => setEventSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleSearchEvents();
                        }
                      }}
                      placeholder="Cari kota, festival, atau jadwal konser..."
                      className="min-w-0 flex-1 bg-[#11140E] px-2.5 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={searchingEvents}
                      onClick={() => void handleSearchEvents()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-none bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25 disabled:opacity-50"
                    >
                      {searchingEvents ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Search className="h-3.5 w-3.5" />
                      )}
                      Cari
                    </button>
                  </div>
                  {eventSearchError && (
                    <p className="text-[11px] text-[#FF8E72]">{eventSearchError}</p>
                  )}
                  {eventSearchResults.length > 0 && (
                    <div className="max-h-44 space-y-1.5 overflow-y-auto pt-1">
                      {eventSearchResults.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-start justify-between gap-2 bg-[#11140E] p-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-[11px] font-medium text-white">
                              {ev.title}
                            </p>
                            <p className="mt-0.5 text-[10px] text-white/70">
                              {ev.source}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={eventSlides.length >= 10}
                            onClick={() => handleAddSearchedEventToCarousel(ev)}
                            className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#FF8E72]/50 bg-[#FF8E72]/10 px-2 py-1 text-[10px] font-semibold text-[#FF8E72] transition hover:bg-[#FF8E72] hover:text-[#0C0F0A] disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" />
                            Slide
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {multiSlides[activeMultiIndex]?.eventIsCover ? (
                  <>
                    <div>
                      <label className="mb-1 block text-[11px] text-white/70">
                        Judul Cover Weekly Gigs (Slide 1)
                      </label>
                      <input
                        type="text"
                        value={draft.eventCoverHeadline || ""}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            eventCoverHeadline: e.target.value,
                          }))
                        }
                        placeholder="WEEKLY GIGS!"
                        className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-white/70">
                        Subjudul / Periode Tanggal & Kota
                      </label>
                      <AutoResizeTextarea
                        rows={2}
                        value={draft.eventCoverSubtitle || ""}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            eventCoverSubtitle: e.target.value,
                          }))
                        }
                        placeholder="14–20 DESEMBER 2026 • JAKARTA, BANDUNG, YOGYA"
                        className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="mb-1 block text-[11px] text-white/70">
                        Tanggal & Kota (Pill Badge)
                      </label>
                      <input
                        type="text"
                        value={draft.eventDateCity || ""}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            eventDateCity: e.target.value,
                          }))
                        }
                        placeholder="Contoh: SAB, 19 DES • JAKARTA"
                        className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-white/70">
                        Nama Event (Apfel Grotezk Bold)
                      </label>
                      <AutoResizeTextarea
                        rows={2}
                        value={draft.eventTitle || ""}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, eventTitle: e.target.value }))
                        }
                        placeholder="Contoh: Synchronize Fest Pre-Party 2026"
                        className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-white/70">
                        Venue, HTM & Lineup
                      </label>
                      <AutoResizeTextarea
                        rows={2}
                        value={draft.eventMeta || ""}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, eventMeta: e.target.value }))
                        }
                        placeholder="Contoh: M Bloc Space • HTM Rp150K • Reality Club, Hindia"
                        className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-white/70">
                        Tag Akun IG Event / EO Slide {activeMultiIndex + 1} (Opsional)
                      </label>
                      <input
                        type="text"
                        value={multiSlides[activeMultiIndex]?.igTag || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setMultiSlides((prev) =>
                            prev.map((slide, idx) =>
                              idx === activeMultiIndex
                                ? { ...slide, igTag: val }
                                : slide
                            )
                          );
                        }}
                        placeholder="Contoh: @synchronizefest, @mblocspace"
                        className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-white/70">
                        Blurb Footer WEEKLY GIGS!
                      </label>
                      <AutoResizeTextarea
                        rows={2}
                        value={draft.eventBlurb || ""}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, eventBlurb: e.target.value }))
                        }
                        className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </>
            )}

            {draft.template === "release" && (
              <>
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="text-xs font-medium text-white/85">
                      Teks Lead Rilisan (Switzer)
                    </label>
                    <div className="flex items-center gap-2">
                      {draft.releaseLead.length > 180 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              releaseLead: summarizeToLimit(p.releaseLead, 180),
                            }))
                          }
                          className="cursor-pointer bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/85 hover:bg-white/20"
                        >
                          Ringkas otomatis
                        </button>
                      )}
                      <span
                        className={`text-[11px] font-medium ${
                          draft.releaseLead.length > 180
                            ? "text-[#FF8E72]"
                            : "text-white/70"
                        }`}
                      >
                        {draft.releaseLead.length} / 180
                      </span>
                    </div>
                  </div>
                  <AutoResizeTextarea
                    rows={Math.max(3, Math.min(8, Math.ceil((draft.releaseLead?.length || 40) / 42)))}
                    style={{ fieldSizing: "content" } as React.CSSProperties}
                    value={draft.releaseLead}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, releaseLead: e.target.value }))
                    }
                    className="w-full resize-none bg-[#0C0F0A] px-3 py-2 text-xs leading-relaxed text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                  />
                  <p className="mt-1 text-[11px] text-white/70">
                    Format: <code className="text-white/80">**Nama Artis**</code> bold,{" "}
                    <code className="text-white/80">*“Judul Lagu”*</code> miring bold.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-white/70">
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
                    className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                  />
                  <p className="mt-1 text-[10px] text-white/70">
                    Akun IG akan otomatis di-tag di foto slide ini (pastikan username IG publik & valid).
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-white/70">
                    Blurb Footer NAWRELEASE!
                  </label>
                  <AutoResizeTextarea
                    rows={3}
                    value={draft.releaseBlurb}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, releaseBlurb: e.target.value }))
                    }
                    className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                  />
                </div>
              </>
            )}

            {draft.template === "chart" && (
              <>
                <div className="flex flex-col gap-2 bg-[#0C0F0A] px-3 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-medium text-white/75">
                        Chart Mingguan (2 Slide: Spotify + Apple)
                      </span>
                      {chartWeekLabel &&
                      chartWeekLabel !== getWeeklyChartPeriodLabel() ? (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          Data minggu lalu
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={loadingTop5Chart}
                        onClick={() => void loadTop5ChartData("both", true)}
                        className="inline-flex cursor-pointer items-center gap-1.5 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25 disabled:opacity-50"
                        title="Tarik ulang Spotify & Apple Music minggu ini"
                      >
                        {loadingTop5Chart ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3 w-3" />
                        )}
                        Muat Spotify + Apple
                      </button>
                      <button
                        type="button"
                        disabled={loadingTop5Chart}
                        onClick={() => void loadTop5ChartData("spotify", true)}
                        className="inline-flex cursor-pointer items-center gap-1 bg-white/5 px-2 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/15 disabled:opacity-50"
                      >
                        Spotify
                      </button>
                      <button
                        type="button"
                        disabled={loadingTop5Chart}
                        onClick={() => void loadTop5ChartData("apple", true)}
                        className="inline-flex cursor-pointer items-center gap-1 bg-white/5 px-2 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/15 disabled:opacity-50"
                      >
                        Apple
                      </button>
                    </div>
                  </div>
                  {chartFetchedAt || chartErrors.spotify || chartErrors.apple ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      {chartFetchedAt ? (
                        <span className="text-white/55">
                          Diperbarui:{" "}
                          {new Date(chartFetchedAt).toLocaleString("id-ID", {
                            weekday: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      ) : (
                        <span />
                      )}
                      {chartErrors.spotify || chartErrors.apple ? (
                        <span className="text-red-400">
                          {[chartErrors.spotify, chartErrors.apple]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-white/70">
                      Judul Poster Chart
                    </label>
                    <input
                      type="text"
                      value={draft.chartTitle || "TOP 5 CHART INDONESIA"}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, chartTitle: e.target.value }))
                      }
                      className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-white/70">
                      Tanggal / Periode
                    </label>
                    <input
                      type="text"
                      value={draft.chartSubtitle || ""}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, chartSubtitle: e.target.value }))
                      }
                      placeholder="15 DES 2026"
                      className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  {(draft.chartEntries || []).slice(0, 5).map((entry, idx) => (
                    <div
                      key={entry.rank}
                      className="grid grid-cols-12 items-center gap-1.5 bg-[#0C0F0A] p-2"
                    >
                      <span className="col-span-1 text-center text-xs font-bold text-white/80">
                        #{idx + 1}
                      </span>
                      <input
                        type="text"
                        value={entry.track}
                        onChange={(e) => {
                          const val = e.target.value;
                          setChartManualEdited(true);
                          setDraft((p) => ({
                            ...p,
                            chartEntries: (p.chartEntries || []).map((it, i) =>
                              i === idx ? { ...it, track: val } : it
                            ),
                          }));
                        }}
                        placeholder="Judul Lagu"
                        className="col-span-5 rounded border border-white/15 bg-[#11140E] px-2 py-1 text-[11px] text-white focus:border-[#B9F005] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={entry.artist}
                        onChange={(e) => {
                          const val = e.target.value;
                          setChartManualEdited(true);
                          setDraft((p) => ({
                            ...p,
                            chartEntries: (p.chartEntries || []).map((it, i) =>
                              i === idx ? { ...it, artist: val } : it
                            ),
                          }));
                        }}
                        placeholder="Artis"
                        className="col-span-4 rounded border border-white/15 bg-[#11140E] px-2 py-1 text-[11px] text-white focus:border-[#B9F005] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={entry.genre}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((p) => ({
                            ...p,
                            chartEntries: (p.chartEntries || []).map((it, i) =>
                              i === idx ? { ...it, genre: val } : it
                            ),
                          }));
                        }}
                        placeholder="Genre"
                        className="col-span-2 rounded border border-white/15 bg-[#11140E] px-2 py-1 text-[11px] text-white focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {draft.template === "quote" && (
              <>
                <div className="flex items-center justify-between bg-[#0C0F0A] px-3 py-2">
                  <span className="text-[11px] font-medium text-white/75">
                    Rasio Quote
                  </span>
                  <div className="flex items-center gap-1 bg-[#11140E] p-0.5">
                    {(
                      [
                        { id: "story", label: "9:16 Story" },
                        { id: "feed", label: "4:5 Feed" },
                      ] as const
                    ).map((opt) => {
                      const active = (draft.quoteAspect ?? "story") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({ ...p, quoteAspect: opt.id }))
                          }
                          className={`rounded px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? "bg-[#B9F005] text-[#0C0F0A]"
                              : "text-white/70 hover:text-white"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-white/70">
                    Kutipan / Lirik / Statement
                  </label>
                  <AutoResizeTextarea
                    rows={3}
                    value={draft.quoteText || ""}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, quoteText: e.target.value }))
                    }
                    placeholder="Tulis kutipan lirik atau statement artis..."
                    className="w-full bg-[#0C0F0A] px-3 py-2 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-white/70">
                    Nama Artis / Narasumber
                  </label>
                  <input
                    type="text"
                    value={draft.quoteAuthor || ""}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, quoteAuthor: e.target.value }))
                    }
                    placeholder="Contoh: Hindia / Reality Club"
                    className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-white/70">
                    Konteks / Judul Lagu / Sumber
                  </label>
                  <input
                    type="text"
                    value={draft.quoteContext || ""}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, quoteContext: e.target.value }))
                    }
                    placeholder="Contoh: Wawancara Nawaknow • 2026"
                    className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                  />
                </div>
              </>
            )}

            {draft.template === "reels" && (
              <>
                <div>
                  <label className="mb-1 block text-[11px] text-white/70">
                    Teks Hook 3 Detik Pertama (Otomatis UPPERCASE)
                  </label>
                  <AutoResizeTextarea
                    rows={2}
                    value={draft.reelsHook}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, reelsHook: e.target.value }))
                    }
                    className="w-full bg-[#0C0F0A] px-3 py-2 text-xs font-bold uppercase text-white focus:border-[#B9F005] focus:outline-none"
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
                              : "border-white/15 bg-[#0C0F0A] text-white/70 hover:border-white/30 hover:text-white"
                          }`}
                        >
                          {hook}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-white/70">
                    Watermark Credit Uploader (Otomatis terisi dari link)
                  </label>
                  <input
                    type="text"
                    value={draft.videoCredit}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, videoCredit: e.target.value }))
                    }
                    placeholder="Contoh: Video: @username"
                    className="w-full bg-[#0C0F0A] px-3 py-1.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-white/70">Posisi:</span>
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
                            : "border-white/15 bg-[#0C0F0A] text-white/70 hover:text-white"
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 bg-[#0C0F0A] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-white">
                      <Film className="h-3.5 w-3.5 text-[#B9F005]" />
                      Sumber Video (Link IG / TikTok / X / FB / YT)
                    </span>
                    <select
                      value={hookSeconds}
                      onChange={(e) => {
                        setHookSeconds(Number(e.target.value));
                        setPreviewShowHook(true);
                      }}
                      className="rounded border border-white/15 bg-[#11140E] px-2 py-0.5 text-[11px] text-white"
                    >
                      <option value={3}>Tampil 3 detik pertama</option>
                      <option value={5}>Tampil 5 detik pertama</option>
                      <option value={999}>Sepanjang video</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-white/70" />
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
                        className="w-full bg-[#11140E] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={fetchingVideo || !videoSourceUrl.trim()}
                      onClick={() => void handleFetchVideoByUrl()}
                      className="h-8 shrink-0 bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25 disabled:opacity-50"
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
                      <label className="mb-1 block text-[10px] text-white/70">
                        Potong Mulai (Opsional, misal 00:30)
                      </label>
                      <input
                        type="text"
                        value={videoStartTime}
                        onChange={(e) => setVideoStartTime(e.target.value)}
                        placeholder="00:30"
                        className="w-full bg-[#11140E] px-2.5 py-1 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-white/70">
                        Potong Selesai (Opsional, misal 01:00)
                      </label>
                      <input
                        type="text"
                        value={videoEndTime}
                        onChange={(e) => setVideoEndTime(e.target.value)}
                        placeholder="01:00"
                        className="w-full bg-[#11140E] px-2.5 py-1 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
                      />
                    </div>
                  </div>

                  {videoFetchError && (
                    <p className="text-[11px] text-[#FF8E72]">
                      {videoFetchError}
                    </p>
                  )}

                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-none border border-dashed border-white/20 py-2 text-xs text-white/75 hover:border-[#B9F005]">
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
                <div className="space-y-2.5 bg-[#0C0F0A] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-white">
                      <Flame className="h-3.5 w-3.5 text-[#FF8E72]" />
                      Cari Video Viral Shorts (YouTube)
                    </span>
                    <span className="text-[10px] text-white/70">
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
                        className="bg-[#11140E] px-2 py-1 text-[11px] text-white/80 transition hover:border-[#B9F005] hover:text-white disabled:opacity-50"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-white/70" />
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
                        className="w-full bg-[#11140E] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-white/65 focus:border-[#B9F005] focus:outline-none"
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
                          className="flex items-center gap-2.5 bg-[#11140E] p-2"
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
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-white/70">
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
            )}
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 2: CAPTION (moved from center tab to right panel) */}
            <div ref={captionSectionRef} className="bg-[#151911]">
              <button
                type="button"
                onClick={() =>
                  setOpenSections((p) => ({ ...p, caption: !p.caption }))
                }
                className="flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left transition hover:bg-white/[0.04]"
              >
                <span className="text-xs font-semibold text-white">Caption</span>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-medium ${
                      draft.caption.length > 2200
                        ? "text-red-400"
                        : "text-white/70"
                    }`}
                  >
                    {draft.caption.length} / 2.200
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-white/65 transition-transform ${
                      openSections.caption ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </button>
              {openSections.caption && (
                <div className="space-y-2.5 px-3 pb-3 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-white/70">
                      Siap upload (IG / TikTok / Shorts)
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCaption}
                      className="inline-flex cursor-pointer items-center gap-1 bg-white/[0.08] px-2 py-1 text-[11px] font-medium text-white transition hover:bg-white/15"
                    >
                      {copiedCaption ? (
                        <>
                          <Check className="h-3 w-3 text-[#B9F005]" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <AutoResizeTextarea
                    rows={Math.max(4, Math.min(10, (draft.caption?.split("\n").length || 3) + 1))}
                    style={{ fieldSizing: "content" } as React.CSSProperties}
                    value={draft.caption}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCaptionsByFormat((prev) => ({
                        ...prev,
                        [draft.template]: val,
                      }));
                      setCaptionDirtyByFormat((prev) => ({
                        ...prev,
                        [draft.template]: true,
                      }));
                      setDraft((p) => ({ ...p, caption: val }));
                    }}
                    className="w-full resize-none bg-[#0C0F0A] p-3 text-xs leading-relaxed text-white focus:outline-none focus:ring-1 focus:ring-[#B9F005]"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-white/65">Hashtag:</span>
                    {[
                      {
                        label: "#NawRELEASE",
                        tags: "#Nawaknow #NawRELEASE #RilisanTerbaru #MusikIndonesia",
                      },
                      {
                        label: "#WeeklyGigs",
                        tags: "#Nawaknow #WeeklyGigs #AgendaKonser #GigsIndonesia",
                      },
                      {
                        label: "#NawaknowNews",
                        tags: "#Nawaknow #NawaknowNews #BeritaMusik #MusikIndonesia",
                      },
                      {
                        label: "#ReelsMusik",
                        tags: "#Nawaknow #ReelsMusik #KonserIndonesia #IndieIndonesia",
                      },
                    ].map((pack) => (
                      <button
                        key={pack.label}
                        type="button"
                        onClick={() => {
                          const nextVal = draft.caption.includes(pack.label)
                            ? draft.caption
                            : `${draft.caption.trim()}\n\n${pack.tags}`.trim();
                          setCaptionsByFormat((prev) => ({
                            ...prev,
                            [draft.template]: nextVal,
                          }));
                          setCaptionDirtyByFormat((prev) => ({
                            ...prev,
                            [draft.template]: true,
                          }));
                          setDraft((p) => ({
                            ...p,
                            caption: nextVal,
                          }));
                        }}
                        className="cursor-pointer bg-[#0C0F0A] px-2 py-0.5 text-[11px] text-white/75 transition hover:text-[#B9F005]"
                      >
                        + {pack.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 3: FOTO & POSISI */}
            <div ref={mediaSectionRef} className="bg-[#151911]">
              <button
                type="button"
                onClick={() =>
                  setOpenSections((p) => ({ ...p, media: !p.media }))
                }
                className="flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left transition hover:bg-white/[0.04]"
              >
                <span className="text-xs font-semibold text-white">
                  Foto &amp; Posisi
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-white/65 transition-transform ${
                    openSections.media ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openSections.media && (
                <div className="space-y-3 px-3 pb-3 pt-1">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="flex cursor-pointer items-center justify-center gap-2 bg-[#0C0F0A] px-3 py-2 text-xs text-white/85 transition hover:bg-white/10">
                      <ImagePlus className="h-4 w-4 text-[#B9F005]" />
                      <span>Upload Foto Utama</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, "imageUrl")}
                      />
                    </label>
                    {draft.template === "carousel" &&
                      (draft.carouselSlideCount ?? 2) >= 2 && (
                        <>
                          <label className="flex cursor-pointer items-center justify-center gap-2 bg-[#0C0F0A] px-3 py-2 text-xs text-white/85 transition hover:bg-white/10">
                            <ImagePlus className="h-4 w-4 text-[#FF8E72]" />
                            <span>Foto Slide 2</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleImageUpload(e, "secondaryImageUrl")
                              }
                            />
                          </label>
                          {draft.carouselSlideCount === 3 && (
                            <label className="flex cursor-pointer items-center justify-center gap-2 bg-[#0C0F0A] px-3 py-2 text-xs text-white/85 transition hover:bg-white/10 sm:col-span-2">
                              <ImagePlus className="h-4 w-4 text-[#B9F005]" />
                              <span>Foto Slide 3 (Opsional)</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleImageUpload(e, "thirdImageUrl")
                                }
                              />
                            </label>
                          )}
                        </>
                      )}
                  </div>

                  <div className="space-y-3 bg-[#0C0F0A] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-white/85">
                        Posisi &amp; ukuran foto
                      </span>
                      <button
                        type="button"
                        disabled={
                          draft.photoX === 0.5 &&
                          draft.photoY === 0.35 &&
                          draft.photoZoom === 1
                        }
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            photoX: 0.5,
                            photoY: 0.35,
                            photoZoom: 1,
                          }))
                        }
                        className="cursor-pointer text-[11px] font-medium text-white/75 transition hover:text-[#B9F005] disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        Reset
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                            setDraft((p) => ({
                              ...p,
                              photoX: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#89B304]"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                            setDraft((p) => ({
                              ...p,
                              photoY: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#89B304]"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                          className="w-full accent-[#89B304]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 bg-[#0C0F0A] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-white/85">
                        Posisi &amp; ukuran teks
                      </span>
                      <button
                        type="button"
                        disabled={
                          draft.textOffsetX === 0 &&
                          draft.textOffsetY === 0 &&
                          draft.textSizeScale === 1
                        }
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            textOffsetX: 0,
                            textOffsetY: 0,
                            textSizeScale: 1,
                          }))
                        }
                        className="cursor-pointer text-[11px] font-medium text-white/75 transition hover:text-[#B9F005] disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        Reset
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                          className="w-full accent-[#89B304]"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] text-white/75">
                          <span>Teks Y</span>
                          <span>{draft.textOffsetY}px</span>
                        </div>
                        <input
                          type="range"
                          min={-120}
                          max={120}
                          step={4}
                          value={draft.textOffsetY}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              textOffsetY: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#89B304]"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] text-white/75">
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
                          className="w-full accent-[#89B304]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 4: PALET */}
            <div ref={paletteSectionRef} className="bg-[#151911]">
              <button
                type="button"
                onClick={() =>
                  setOpenSections((p) => ({ ...p, palette: !p.palette }))
                }
                className="flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left transition hover:bg-white/[0.04]"
              >
                <span className="text-xs font-semibold text-white">Palet</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-white/65 transition-transform ${
                    openSections.palette ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openSections.palette && (
                <div className="space-y-3 px-3 pb-3 pt-1">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {PALETTE_PRESETS.map((preset) => {
                      const active = palette.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setPalette(preset)}
                          className={`flex cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-xs transition ${
                            active
                              ? "bg-white/15 text-white ring-1 ring-[#B9F005]"
                              : "bg-[#0C0F0A] text-white/80 hover:bg-white/10"
                          }`}
                        >
                          <span className="flex shrink-0 -space-x-1">
                            <span
                              className="h-3.5 w-3.5"
                              style={{ backgroundColor: preset.primaryBg }}
                            />
                            <span
                              className="h-3.5 w-3.5"
                              style={{ backgroundColor: preset.slide2BodyBg }}
                            />
                          </span>
                          <span className="truncate font-medium">
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-3 bg-[#0C0F0A] p-3">
                    <div>
                      <p className="mb-1.5 text-[11px] text-white/75">
                        Warna Pita Utama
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
                            className={`h-6 w-6 cursor-pointer transition ${
                              palette.primaryBg === c.hex
                                ? "ring-2 ring-[#B9F005]"
                                : "opacity-85 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="mb-1.5 text-[11px] text-white/75">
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
                            className={`h-6 w-6 cursor-pointer transition ${
                              palette.slide2BodyBg === c.hex
                                ? "ring-2 ring-[#B9F005]"
                                : "opacity-85 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* COL 2 (CENTER): Pure Preview Stage + Antrean Drawer Button */}
        <section
          className={`flex flex-col border border-white/10 bg-[#11140E] lg:order-2 lg:h-full lg:overflow-hidden ${
            articlePanelOpen ? "lg:col-span-5" : "lg:col-span-7"
          }`}
        >
          <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
            <div className="flex min-w-0 items-center gap-2">
              {!articlePanelOpen && (
                <button
                  type="button"
                  onClick={() => setArticlePanelOpen(true)}
                  title="Buka panel artikel"
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 bg-white/[0.08] px-2 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/15 hover:text-white"
                >
                  <PanelLeftOpen className="h-3.5 w-3.5" />
                  <span>Artikel</span>
                </button>
              )}
              <h2 className="shrink-0 text-xs font-semibold text-white">
                Preview
              </h2>
              <span className="hidden truncate text-[11px] text-white/65 sm:inline">
                {draft.template === "reels"
                  ? "9:16 · 1080×1920 · IG Reels / TikTok / Shorts"
                  : draft.template === "quote" &&
                      (draft.quoteAspect ?? "story") === "story"
                    ? "9:16 · 1080×1920 · Instagram Story"
                    : "4:5 · 1080×1350 · Instagram Feed / Carousel"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setQueueDrawerOpen(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 bg-white/[0.08] px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/15"
              title="Buka drawer antrean jadwal"
            >
              <CalendarClock className="h-3.5 w-3.5 text-white/75" />
              <span>Antrean</span>
              <span
                className={`px-1.5 py-0.2 text-[11px] font-semibold ${
                  scheduleQueue.some((i) => i.status === "PENDING")
                    ? "bg-[#B9F005] text-[#0C0F0A]"
                    : "bg-white/15 text-white/85"
                }`}
              >
                {scheduleQueue.length}
              </span>
            </button>
          </div>

          <div className="flex flex-1 min-h-0 flex-col overflow-hidden p-3">
            <div className="mb-2 flex shrink-0 flex-wrap items-center justify-end gap-2">

              {/* Export & View Controls (stable single-line toolbar, Download options consolidated) */}
              <div className="flex shrink-0 items-center gap-1.5">
                {draft.template === "carousel" && (
                  <>
                    {(draft.carouselSlideCount ?? 2) >= 2 && (
                      <Button
                        size="sm"
                        onClick={() => {
                          const ref =
                            activeCarouselSlide === 0
                              ? slide1Ref
                              : activeCarouselSlide === 1
                                ? slide2Ref
                                : slide3Ref;
                          if (ref.current) {
                            downloadCanvasPng(
                              ref.current,
                              `nawaknow-slide-${activeCarouselSlide + 1}.png`
                            );
                          }
                        }}
                        title={`Download Slide ${activeCarouselSlide + 1} saja`}
                        className="h-8 cursor-pointer rounded-none bg-white/[0.06] px-2.5 text-xs font-medium text-white/85 hover:bg-white/15"
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        Download slide ini
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => {
                        if ((draft.carouselSlideCount ?? 2) >= 2) {
                          void handleDownloadCarouselAll();
                        } else if (slide1Ref.current) {
                          downloadCanvasPng(slide1Ref.current, "nawaknow-slide-1.png");
                        }
                      }}
                      className="h-8 cursor-pointer rounded-none bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      {(draft.carouselSlideCount ?? 2) >= 2
                        ? `Download semua (${draft.carouselSlideCount ?? 2} PNG)`
                        : "Download PNG"}
                    </Button>
                  </>
                )}

                {(draft.template === "release" || draft.template === "event") && (
                  <>
                    {multiSlides.length > 1 && (
                      <Button
                        size="sm"
                        onClick={() => {
                          const isEventMode = draft.template === "event";
                          const prefix = isEventMode
                            ? "nawaknow-gigs"
                            : "nawaknow-release";
                          if (releaseRef.current) {
                            downloadCanvasPng(
                              releaseRef.current,
                              `${prefix}-slide-${activeMultiIndex + 1}.png`
                            );
                          }
                        }}
                        title={`Download Slide ${activeMultiIndex + 1} saja`}
                        className="h-8 cursor-pointer rounded-none bg-white/[0.06] px-2.5 text-xs font-medium text-white/85 hover:bg-white/15"
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        Download slide ini
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={async () => {
                        const isEventMode = draft.template === "event";
                        const prefix = isEventMode
                          ? "nawaknow-gigs"
                          : "nawaknow-release";
                        if (multiSlides.length <= 1) {
                          if (releaseRef.current) {
                            downloadCanvasPng(
                              releaseRef.current,
                              `${prefix}.png`
                            );
                          }
                          return;
                        }
                        for (let i = 0; i < multiSlides.length; i++) {
                          const c = document.createElement("canvas");
                          const slideDraft = applyReleaseSlideToDraft(
                            draft,
                            multiSlides[i]
                          );
                          if (isEventMode) {
                            await renderEventSlide(c, slideDraft, palette);
                          } else {
                            await renderReleaseSlide(c, slideDraft, palette);
                          }
                          downloadCanvasPng(c, `${prefix}-${i + 1}.png`);
                          await new Promise((r) => setTimeout(r, 150));
                        }
                      }}
                      className="h-8 cursor-pointer rounded-none bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      {multiSlides.length > 1
                        ? `Download semua (${multiSlides.length} PNG)`
                        : "Download PNG"}
                    </Button>
                  </>
                )}

                {draft.template === "chart" && (
                  <>
                    {chartSlides.length > 1 && (
                      <Button
                        size="sm"
                        onClick={() => {
                          if (releaseRef.current) {
                            downloadCanvasPng(
                              releaseRef.current,
                              `nawaknow-top5-chart-slide-${activeChartIndex + 1}.png`
                            );
                          }
                        }}
                        title={`Download Slide ${activeChartIndex + 1} saja`}
                        className="h-8 cursor-pointer rounded-none bg-white/[0.06] px-2.5 text-xs font-medium text-white/85 hover:bg-white/15"
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        Download slide ini
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={async () => {
                        if (chartSlides.length <= 1) {
                          if (releaseRef.current) {
                            downloadCanvasPng(
                              releaseRef.current,
                              "nawaknow-top5-chart.png"
                            );
                          }
                          return;
                        }
                        for (let i = 0; i < chartSlides.length; i++) {
                          const c = document.createElement("canvas");
                          const s = chartSlides[i];
                          await renderChartSlide(
                            c,
                            {
                              ...draft,
                              template: "chart",
                              chartTitle: s.chartTitle,
                              chartSubtitle: s.chartSubtitle,
                              chartEntries: s.chartEntries,
                            },
                            palette
                          );
                          downloadCanvasPng(
                            c,
                            `nawaknow-top5-chart-${s.sourceLabel.toLowerCase().replace(/\s+/g, "-")}.png`
                          );
                          await new Promise((r) => setTimeout(r, 150));
                        }
                      }}
                      className="h-8 cursor-pointer rounded-none bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      {chartSlides.length > 1
                        ? `Download semua (${chartSlides.length} PNG)`
                        : "Download PNG"}
                    </Button>
                  </>
                )}

                {draft.template === "quote" && (
                  <Button
                    size="sm"
                    onClick={() => {
                      if (releaseRef.current) {
                        downloadCanvasPng(
                          releaseRef.current,
                          "nawaknow-quote.png"
                        );
                      }
                    }}
                    className="h-8 cursor-pointer rounded-none bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    {(draft.quoteAspect ?? "story") === "story"
                      ? "Download Story"
                      : "Download PNG"}
                  </Button>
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
                      className="h-8 cursor-pointer rounded-none bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      PNG Transparan
                    </Button>
                    {videoFileUrl && (
                      <Button
                        size="sm"
                        disabled={renderProgress !== null || postingIg}
                        onClick={handleExportVideo}
                        className="bg-white text-xs font-bold text-[#0C0F0A] hover:bg-white/90"
                      >
                        <Film className="mr-1.5 h-3.5 w-3.5" />
                        {renderProgress !== null
                          ? `Rendering ${renderProgress}%`
                          : "Export Video"}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Canvas Preview Area — Darkroom Artboard Stage (fit-to-screen, zero bottom clipping) */}
            <div
              className={`relative flex-1 min-h-0 bg-[#060805] p-2 ${
                (draft.template === "release" || draft.template === "event") &&
                multiPreviewMode === "grid"
                  ? "overflow-y-auto"
                  : "flex flex-col overflow-hidden"
              }`}
              style={{
                backgroundImage:
                  "radial-gradient(rgba(247,255,247,0.06) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            >
            {((draft.template === "release" && draft.releaseLead.length > 220) ||
              (draft.template === "carousel" &&
                draft.coverHeadline.length > 140)) && (
              <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2 bg-amber-500/15 px-2.5 py-1 text-[11px] text-amber-200">
                <span>Teks terlalu kecil di feed IG</span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) =>
                      p.template === "release"
                        ? {
                            ...p,
                            releaseLead: summarizeToLimit(p.releaseLead, 180),
                          }
                        : {
                            ...p,
                            coverHeadline: summarizeToLimit(
                              p.coverHeadline,
                              110
                            ),
                          }
                    )
                  }
                  className="cursor-pointer bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-white/25"
                >
                  Ringkas otomatis
                </button>
              </div>
            )}
            {draft.template === "carousel" && (
              <div className="flex h-full min-h-0 flex-col gap-4">
                <FitArtboard
                  width={1080}
                  height={1350}
                  onCanvasClick={handleCanvasElementClick}
                >
                  <canvas
                    ref={slide1Ref}
                    className={
                      (draft.carouselSlideCount ?? 2) >= 2 &&
                      activeCarouselSlide !== 0
                        ? "hidden"
                        : "h-full w-full"
                    }
                  />
                  {(draft.carouselSlideCount ?? 2) >= 2 && (
                    <canvas
                      ref={slide2Ref}
                      className={
                        activeCarouselSlide !== 1 ? "hidden" : "h-full w-full"
                      }
                    />
                  )}
                  {draft.carouselSlideCount === 3 && (
                    <canvas
                      ref={slide3Ref}
                      className={
                        activeCarouselSlide !== 2 ? "hidden" : "h-full w-full"
                      }
                    />
                  )}
                </FitArtboard>

                {/* Canva-style Bottom Slide Thumbnail Strip (Carousel Berita) */}
                <div className="flex shrink-0 items-center justify-between gap-2 bg-[#11140E] px-3 py-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-1">
                    {([0, 1, 2] as const)
                      .slice(0, draft.carouselSlideCount ?? 2)
                      .map((idx) => {
                        const count = draft.carouselSlideCount ?? 2;
                        const active = activeCarouselSlide === idx;
                        const label =
                          idx === 0
                            ? "Cover"
                            : idx === 1 && count === 3
                              ? "Poin"
                              : "Detail";
                        return (
                          <div
                            key={idx}
                            className={`group relative h-20 w-16 shrink-0 cursor-pointer overflow-hidden bg-[#0C0F0A] transition ${
                              active
                                ? "ring-2 ring-inset ring-[#B9F005]"
                                : "ring-1 ring-inset ring-white/15 hover:ring-white/40"
                            }`}
                            onClick={() => setActiveCarouselSlide(idx)}
                            title={`Slide ${idx + 1} · ${label}`}
                          >
                            <CarouselSlidePreviewThumb
                              slideIndex={idx}
                              draft={draft}
                              palette={palette}
                            />
                            <span className="pointer-events-none absolute bottom-1 left-1 bg-black/80 px-1.5 py-0.5 text-[11px] font-bold text-white">
                              {idx + 1}
                            </span>
                            {idx > 0 && idx === count - 1 && (
                              <button
                                type="button"
                                disabled={postingIg}
                                title={`Hapus Slide ${idx + 1}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDialog({
                                    title: "Hapus slide",
                                    description: `Hapus Slide ${idx + 1} dari Carousel Berita? Anda bisa mengembalikannya lewat tombol Undo.`,
                                    confirmLabel: "Hapus slide",
                                    destructive: true,
                                    onConfirm: () => {
                                      const prevCount = count;
                                      const prevActive = activeCarouselSlide;
                                      const nextCount = (count - 1) as 1 | 2;
                                      setDraft((p) => ({
                                        ...p,
                                        carouselSlideCount: nextCount,
                                      }));
                                      if (activeCarouselSlide >= nextCount) {
                                        setActiveCarouselSlide(
                                          (nextCount - 1) as 0 | 1
                                        );
                                      }
                                      notifyFeedback(
                                        true,
                                        `Slide ${idx + 1} dihapus.`,
                                        {
                                          label: "Undo",
                                          onUndo: () => {
                                            setDraft((p) => ({
                                              ...p,
                                              carouselSlideCount: prevCount,
                                            }));
                                            setActiveCarouselSlide(prevActive);
                                          },
                                        }
                                      );
                                    },
                                  });
                                }}
                                className="absolute right-1 top-1 flex h-5 w-5 cursor-pointer items-center justify-center bg-black/80 text-xs text-white/85 opacity-0 transition group-hover:opacity-100 hover:bg-red-500 hover:text-white"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        );
                      })}
                    {(draft.carouselSlideCount ?? 2) < 3 && (
                      <button
                        type="button"
                        disabled={postingIg}
                        onClick={() => {
                          const count = draft.carouselSlideCount ?? 2;
                          const nextCount = Math.min(3, count + 1) as 1 | 2 | 3;
                          setDraft((p) => ({
                            ...p,
                            carouselSlideCount: nextCount,
                          }));
                          setActiveCarouselSlide((nextCount - 1) as 0 | 1 | 2);
                        }}
                        title="Tambah slide"
                        className="flex h-20 w-16 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 bg-white/[0.04] text-[11px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Slide</span>
                      </button>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="text-[11px] font-medium text-white/70">
                      Slide {activeCarouselSlide + 1}/
                      {draft.carouselSlideCount ?? 2}
                    </span>
                    <div className="inline-flex items-center gap-0.5 bg-[#0C0F0A] p-0.5">
                      <button
                        type="button"
                        disabled={activeCarouselSlide === 0}
                        onClick={() =>
                          setActiveCarouselSlide(
                            Math.max(0, activeCarouselSlide - 1) as 0 | 1 | 2
                          )
                        }
                        title="Slide sebelumnya (←)"
                        className="cursor-pointer px-1.5 py-1 text-xs text-white/80 hover:bg-white/10 disabled:opacity-30"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        disabled={
                          activeCarouselSlide >=
                          (draft.carouselSlideCount ?? 2) - 1
                        }
                        onClick={() =>
                          setActiveCarouselSlide(
                            Math.min(
                              (draft.carouselSlideCount ?? 2) - 1,
                              activeCarouselSlide + 1
                            ) as 0 | 1 | 2
                          )
                        }
                        title="Slide berikutnya (→)"
                        className="cursor-pointer px-1.5 py-1 text-xs text-white/80 hover:bg-white/10 disabled:opacity-30"
                      >
                        →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(draft.template === "release" || draft.template === "event") && (
              <div className="flex h-full min-h-0 flex-col gap-4">
                {/* Slim top utility bar */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 bg-[#11140E] px-3 py-2">
                  <span
                    className="text-xs font-medium text-white/85"
                    title="Gunakan tombol panah kiri/kanan (← →) untuk pindah slide"
                  >
                    Slide {activeMultiIndex + 1}/{multiSlides.length}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setAutoMenuOpen((v) => !v)}
                        className="inline-flex cursor-pointer items-center gap-1 bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white/15"
                      >
                        <Sparkles className="h-3 w-3 text-white/80" />
                        <span>Isi otomatis</span>
                        <ChevronDown className="h-3 w-3 text-white/70" />
                      </button>
                      {autoMenuOpen && (
                        <div className="absolute right-0 top-full z-30 mt-1 w-44 bg-[#161A12] p-1 shadow-2xl">
                          <button
                            type="button"
                            onClick={() => {
                              setAutoMenuOpen(false);
                              handleAutoFillReleaseCarousel();
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left text-xs text-white/85 transition hover:bg-white/10 hover:text-white"
                          >
                            <Sparkles className="h-3 w-3 text-[#B9F005]" />
                            <span>
                              {draft.template === "event"
                                ? "Auto 5 gigs"
                                : "Auto 5 rilisan"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAutoMenuOpen(false);
                              handleBuildReleaseCarouselCaption();
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left text-xs text-white/85 transition hover:bg-white/10 hover:text-white"
                          >
                            <Copy className="h-3 w-3 text-white/65" />
                            <span>Rangkum ke caption</span>
                          </button>
                        </div>
                      )}
                    </div>
                    {multiSlides.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setMultiPreviewMode((m) =>
                            m === "single" ? "grid" : "single"
                          )
                        }
                        title={
                          multiPreviewMode === "grid"
                            ? "Kembali ke tampilan 1 slide"
                            : "Tampilkan semua slide dalam grid"
                        }
                        className={`cursor-pointer px-2 py-1 text-[11px] font-medium transition ${
                          multiPreviewMode === "grid"
                            ? "bg-white/15 text-white"
                            : "bg-white/[0.06] text-white/80 hover:bg-white/15 hover:text-white"
                        }`}
                      >
                        {multiPreviewMode === "grid"
                          ? "Fokus 1 Slide"
                          : "Semua Slide"}
                      </button>
                    )}
                    {multiSlides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const prevSlides = [...multiSlides];
                          const prevIdx = activeMultiIndex;
                          setConfirmDialog({
                            title: "Reset daftar slide",
                            description: `Hapus ${multiSlides.length - 1} slide tambahan dan mulai ulang dari 1 slide? Anda bisa mengembalikannya lewat tombol Undo.`,
                            confirmLabel: "Reset slide",
                            destructive: true,
                            onConfirm: () => {
                              if (draft.template === "event") {
                                const initial = createInitialEventSlides();
                                lastEventIndexRef.current = 0;
                                setActiveEventIndex(0);
                                setEventSlides(initial);
                                setDraft((prev) =>
                                  applyReleaseSlideToDraft(prev, initial[0])
                                );
                              } else {
                                const activeArticle = feedArticles.find(
                                  (a) => a.id === selectedId
                                );
                                const freshSlide = toReleaseSlide(
                                  activeArticle
                                    ? buildDraftFromArticle(activeArticle)
                                    : draft,
                                  activeArticle
                                );
                                lastReleaseIndexRef.current = 0;
                                setActiveReleaseIndex(0);
                                setReleaseSlides([freshSlide]);
                                setDraft((prev) =>
                                  applyReleaseSlideToDraft(prev, freshSlide)
                                );
                              }
                              notifyFeedback(true, "Daftar slide direset.", {
                                label: "Undo",
                                onUndo: () => {
                                  setMultiSlides(prevSlides);
                                  setActiveMultiIndex(prevIdx);
                                  setDraft((p) =>
                                    applyReleaseSlideToDraft(
                                      p,
                                      prevSlides[prevIdx]
                                    )
                                  );
                                },
                              });
                            },
                          });
                        }}
                        className="cursor-pointer bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-red-300/90 transition hover:bg-red-500/20 hover:text-red-200"
                        title="Hapus semua slide tambahan dan mulai ulang dari 1 slide"
                      >
                        Reset Slide
                      </button>
                    )}
                  </div>
                </div>

                {multiPreviewMode === "grid" && multiSlides.length > 1 ? (
                  <div className="grid flex-1 min-h-0 grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
                    {multiSlides.map((slide, idx) => {
                      const active = idx === activeMultiIndex;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => {
                            handleSelectReleaseSlide(idx);
                            setMultiPreviewMode("single");
                          }}
                          className={`group overflow-hidden rounded-none border text-left transition ${
                            active
                              ? "border-[#B9F005] ring-1 ring-[#B9F005]"
                              : "border-white/15 hover:border-white/30"
                          }`}
                        >
                          <div className="bg-[#0C0F0A]">
                            <MultiSlidePreviewThumb
                              slide={slide}
                              baseDraft={draft}
                              palette={palette}
                              isEventMode={draft.template === "event"}
                            />
                          </div>
                          <div className="truncate bg-[#0C0F0A] px-2 py-1.5 text-[10px] font-medium text-white/80">
                            {idx + 1}. {slide.title}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <FitArtboard
                    width={1080}
                    height={1350}
                    onCanvasClick={handleCanvasElementClick}
                  >
                    <canvas ref={releaseRef} className="h-full w-full" />
                  </FitArtboard>
                )}

                {/* Canva-style Bottom Slide Thumbnail Strip (Nawrelease & Weekly Gigs) */}
                <div className="flex shrink-0 items-center justify-between gap-2 bg-[#11140E] px-3 py-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-1">
                    {multiSlides.map((slide, idx) => {
                      const active = idx === activeMultiIndex;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => {
                            handleSelectReleaseSlide(idx);
                          }}
                          title={`${idx + 1}. ${slide.title || "Untitled"}`}
                          className={`relative h-20 w-16 shrink-0 cursor-pointer overflow-hidden bg-[#0C0F0A] transition ${
                            active
                              ? "ring-2 ring-inset ring-[#B9F005]"
                              : "ring-1 ring-inset ring-white/15 hover:ring-white/40"
                          }`}
                        >
                          <MultiSlidePreviewThumb
                            slide={slide}
                            baseDraft={draft}
                            palette={palette}
                            isEventMode={draft.template === "event"}
                          />
                          <span className="pointer-events-none absolute bottom-1 left-1 bg-black/80 px-1.5 py-0.5 text-[11px] font-bold text-white">
                            {idx + 1}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={multiSlides.length >= 10}
                      onClick={handleAddBlankReleaseSlide}
                      title="Tambah slide baru"
                      className="flex h-20 w-16 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 bg-white/[0.04] text-[11px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white disabled:opacity-35"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Slide</span>
                    </button>
                  </div>

                  {/* Active slide actions: move left/right, duplicate, delete */}
                  <div className="flex shrink-0 items-center gap-1 bg-[#0C0F0A] p-1">
                    <button
                      type="button"
                      disabled={multiSlides.length <= 1 || activeMultiIndex === 0}
                      onClick={() => handleMoveReleaseSlide(activeMultiIndex, -1)}
                      title="Geser slide aktif ke kiri"
                      className="cursor-pointer px-2 py-1 text-xs text-white/80 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={
                        multiSlides.length <= 1 ||
                        activeMultiIndex >= multiSlides.length - 1
                      }
                      onClick={() => handleMoveReleaseSlide(activeMultiIndex, 1)}
                      title="Geser slide aktif ke kanan"
                      className="cursor-pointer px-2 py-1 text-xs text-white/80 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      →
                    </button>
                    <button
                      type="button"
                      disabled={multiSlides.length >= 10}
                      onClick={() => handleDuplicateReleaseSlide(activeMultiIndex)}
                      title="Duplikat slide aktif"
                      className="cursor-pointer p-1.5 text-white/80 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={multiSlides.length <= 1}
                      onClick={() => {
                        const tplLabel =
                          draft.template === "event"
                            ? "Weekly Gigs"
                            : "Nawrelease";
                        const targetSlide = multiSlides[activeMultiIndex];
                        const prevSlides = [...multiSlides];
                        const prevIdx = activeMultiIndex;
                        setConfirmDialog({
                          title: "Hapus slide",
                          description: `Hapus Slide ${prevIdx + 1} (${targetSlide?.title || "Slide"}) dari ${tplLabel}? Anda bisa mengembalikannya lewat tombol Undo.`,
                          confirmLabel: "Hapus slide",
                          destructive: true,
                          onConfirm: () => {
                            handleRemoveReleaseSlide(prevIdx);
                            notifyFeedback(
                              true,
                              `Slide ${prevIdx + 1} dihapus.`,
                              {
                                label: "Undo",
                                onUndo: () => {
                                  setMultiSlides(prevSlides);
                                  setActiveMultiIndex(prevIdx);
                                  setDraft((p) =>
                                    applyReleaseSlideToDraft(
                                      p,
                                      prevSlides[prevIdx]
                                    )
                                  );
                                },
                              }
                            );
                          },
                        });
                      }}
                      title="Hapus slide aktif"
                      className="cursor-pointer p-1.5 text-red-300/90 hover:bg-red-500/20 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {draft.template === "chart" && (
              chartSlides.length > 1 ? (
                <div className="flex h-full min-h-0 flex-col gap-4">
                  <FitArtboard width={1080} height={1350}>
                    <canvas ref={releaseRef} className="h-full w-full" />
                  </FitArtboard>
                  <div className="flex shrink-0 items-center justify-between gap-2 bg-[#11140E] px-3 py-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-1">
                      {chartSlides.map((slide, idx) => {
                        const active = idx === activeChartIndex;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            onClick={() => handleSelectChartSlide(idx as 0 | 1)}
                            title={`Slide ${idx + 1} · ${slide.sourceLabel}`}
                            className={`relative h-20 w-16 shrink-0 cursor-pointer overflow-hidden bg-[#0C0F0A] transition ${
                              active
                                ? "ring-2 ring-inset ring-[#B9F005]"
                                : "ring-1 ring-inset ring-white/15 hover:ring-white/40"
                            }`}
                          >
                            <ChartSlidePreviewThumb
                              slide={slide}
                              baseDraft={draft}
                              palette={palette}
                            />
                            <span className="pointer-events-none absolute bottom-1 left-1 bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {idx + 1} · {slide.sourceLabel === "Spotify" ? "SP" : "AM"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-[11px] font-medium text-white/70">
                        Slide {activeChartIndex + 1}/{chartSlides.length}
                      </span>
                      <div className="inline-flex items-center gap-0.5 bg-[#0C0F0A] p-0.5">
                        <button
                          type="button"
                          disabled={activeChartIndex === 0}
                          onClick={() => handleSelectChartSlide(0)}
                          title="Slide sebelumnya (←)"
                          className="cursor-pointer px-1.5 py-1 text-xs text-white/80 hover:bg-white/10 disabled:opacity-30"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          disabled={activeChartIndex >= chartSlides.length - 1}
                          onClick={() => handleSelectChartSlide(1)}
                          title="Slide berikutnya (→)"
                          className="cursor-pointer px-1.5 py-1 text-xs text-white/80 hover:bg-white/10 disabled:opacity-30"
                        >
                          →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <FitArtboard width={1080} height={1350}>
                  <canvas ref={releaseRef} className="h-full w-full" />
                </FitArtboard>
              )
            )}

            {draft.template === "quote" && (
              <FitArtboard
                width={1080}
                height={(draft.quoteAspect ?? "story") === "story" ? 1920 : 1350}
              >
                <canvas ref={releaseRef} className="h-full w-full" />
              </FitArtboard>
            )}

            {draft.template === "reels" && (
              <FitArtboard width={1080} height={1920}>
                <div
                  className="relative h-full w-full overflow-hidden bg-[#0C0F0A]"
                  style={
                    reelsPreviewTransparent
                      ? {
                          backgroundImage:
                            "linear-gradient(45deg, #222 25%, transparent 25%), linear-gradient(-45deg, #222 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #222 75%), linear-gradient(-45deg, transparent 75%, #222 75%)",
                          backgroundSize: "20px 20px",
                          backgroundPosition:
                            "0 0, 0 10px, 10px -10px, -10px 0px",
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
                        const shouldShow =
                          e.currentTarget.currentTime <= hookSeconds;
                        setPreviewShowHook((prev) =>
                          prev === shouldShow ? prev : shouldShow
                        );
                      }}
                      onSeeked={(e) => {
                        setPreviewShowHook(
                          e.currentTarget.currentTime <= hookSeconds
                        );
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
              </FitArtboard>
            )}
            </div>

            {/* Publish & Schedule Dock (Buffer-style target chips + coral split button) */}
            {(() => {
              const postDisabledReason = postingIg
                ? igPostStatus || "Sedang memproses..."
                : !selectedId &&
                    (draft.template === "carousel" ||
                      ((draft.template === "release" ||
                        draft.template === "event") &&
                        multiSlides.length === 0))
                  ? "Pilih artikel terlebih dahulu"
                  : draft.template === "carousel" &&
                      !draft.coverHeadline.trim()
                    ? "Isi headline slide terlebih dahulu"
                    : draft.template === "release" &&
                        !draft.releaseLead.trim()
                      ? "Isi teks rilis terlebih dahulu"
                      : draft.template === "event" &&
                          !(draft.eventTitle ?? "").trim() &&
                          !multiSlides.some((s) =>
                            Boolean((s.eventTitle ?? "").trim())
                          )
                        ? "Isi judul event terlebih dahulu"
                        : draft.template === "quote" &&
                            !(draft.quoteText ?? "").trim()
                          ? "Isi kutipan terlebih dahulu"
                          : draft.template === "reels" && !videoFileUrl
                            ? "Pilih atau upload video Reels terlebih dahulu"
                            : draft.template === "reels" &&
                                renderProgress !== null
                              ? "Sedang merender video..."
                            : draft.template === "chart" &&
                                chartSlides.length === 0 &&
                                !chartManualEdited
                              ? "Data chart belum dimuat. Klik Muat Spotify + Apple atau edit 5 lagu manual."
                              : draft.template === "chart" &&
                                  (chartSlides.length > 0
                                    ? !chartSlides.every(
                                        (s) =>
                                          s.chartEntries.length >= 5 &&
                                          s.chartEntries
                                            .slice(0, 5)
                                            .every(
                                              (e) =>
                                                e.track.trim().length > 0 &&
                                                e.artist.trim().length > 0
                                            )
                                      )
                                    : (draft.chartEntries || []).length < 5 ||
                                      !(draft.chartEntries || [])
                                        .slice(0, 5)
                                        .every(
                                          (e) =>
                                            e.track.trim().length > 0 &&
                                            e.artist.trim().length > 0
                                        ))
                                ? "Setiap slide chart harus memiliki 5 lagu lengkap (judul & artis)"
                                : !draft.caption.trim()
                                  ? "Isi caption terlebih dahulu"
                                  : null;

              const targetSummaryLabel =
                targetInstagram && targetFacebook
                  ? "Instagram (@nawaknow) + Facebook Page"
                  : targetFacebook
                    ? "Facebook Page"
                    : "Instagram (@nawaknow)";

              const splitButtonLabel = postingIg
                ? igPostStatus || "Posting..."
                : targetInstagram && targetFacebook
                  ? "Post ke IG & FB Page"
                  : targetFacebook
                    ? "Post ke Facebook Page"
                    : "Post ke Instagram";

              const slideSummaryLabel =
                draft.template === "carousel"
                  ? `${draft.carouselSlideCount ?? 2} slide`
                  : draft.template === "release" || draft.template === "event"
                    ? `${multiSlides.length} slide`
                    : draft.template === "chart"
                      ? `${Math.max(1, chartSlides.length)} slide`
                      : draft.template === "reels"
                        ? "1 video Reels"
                        : "1 slide";

              return (
                <div className="relative mt-2 shrink-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0C0F0A] px-3 py-2">
                    <div
                      className="flex flex-wrap items-center gap-1.5"
                      role="group"
                      aria-label="Tujuan posting"
                    >
                      <button
                        type="button"
                        disabled={postingIg}
                        aria-pressed={targetInstagram}
                        onClick={() => {
                          if (targetInstagram && !targetFacebook) {
                            notifyFeedback(
                              false,
                              "Minimal satu tujuan posting harus aktif."
                            );
                            return;
                          }
                          setTargetInstagram((v) => !v);
                        }}
                        title={
                          targetInstagram && !targetFacebook
                            ? "Minimal satu tujuan harus aktif"
                            : "Toggle tujuan Instagram"
                        }
                        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium transition ${
                          targetInstagram
                            ? "bg-[#B9F005]/15 text-[#B9F005] ring-1 ring-[#B9F005]/50"
                            : "bg-white/[0.06] text-white/70 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            targetInstagram ? "bg-[#B9F005]" : "bg-white/30"
                          }`}
                        />
                        <span>Instagram</span>
                      </button>

                      <button
                        type="button"
                        disabled={postingIg}
                        aria-pressed={targetFacebook}
                        onClick={() => {
                          if (targetFacebook && !targetInstagram) {
                            notifyFeedback(
                              false,
                              "Minimal satu tujuan posting harus aktif."
                            );
                            return;
                          }
                          setTargetFacebook((v) => !v);
                        }}
                        title={
                          targetFacebook && !targetInstagram
                            ? "Minimal satu tujuan harus aktif"
                            : "Toggle tujuan Facebook Page"
                        }
                        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium transition ${
                          targetFacebook
                            ? "bg-[#B9F005]/15 text-[#B9F005] ring-1 ring-[#B9F005]/50"
                            : "bg-white/[0.06] text-white/70 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            targetFacebook ? "bg-[#B9F005]" : "bg-white/30"
                          }`}
                        />
                        <span>Facebook Page</span>
                      </button>
                    </div>

                    <div
                      className="relative inline-flex items-center"
                      title={postDisabledReason ?? undefined}
                    >
                      <button
                        type="button"
                        disabled={postingIg || Boolean(postDisabledReason)}
                        title={postDisabledReason ?? "Konfirmasi posting sekarang"}
                        onClick={() => {
                          setScheduleOpen(false);
                          setPostMenuOpen(false);
                          setPostConfirmOpen(true);
                        }}
                        className="inline-flex h-8 cursor-pointer items-center bg-[#FF8E72] px-3.5 text-xs font-bold text-[#0C0F0A] transition hover:bg-[#FF8E72]/90 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {postingIg ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        <span>{splitButtonLabel}</span>
                      </button>
                      <button
                        type="button"
                        disabled={postingIg || Boolean(postDisabledReason)}
                        aria-label="Opsi posting"
                        aria-haspopup="menu"
                        aria-expanded={postMenuOpen}
                        title={postDisabledReason ?? "Pilih Post sekarang atau Jadwalkan"}
                        onClick={() => setPostMenuOpen((v) => !v)}
                        onKeyDown={(e) => {
                          if (e.key === "ArrowDown") {
                            e.preventDefault();
                            setPostMenuOpen(true);
                            window.setTimeout(
                              () => postMenuFirstItemRef.current?.focus(),
                              0
                            );
                          } else if (e.key === "Escape") {
                            setPostMenuOpen(false);
                          }
                        }}
                        className="inline-flex h-8 w-7 cursor-pointer items-center justify-center border-l border-[#0C0F0A]/25 bg-[#FF8E72] text-[#0C0F0A] transition hover:bg-[#FF8E72]/90 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>

                      {postMenuOpen && !postingIg && (
                        <div
                          role="menu"
                          aria-label="Menu aksi posting"
                          className="absolute bottom-full right-0 z-40 mb-2 w-44 bg-[#161A12] p-1 shadow-2xl ring-1 ring-white/10"
                          onKeyDown={(e) => {
                            if (e.key === "Escape") {
                              e.preventDefault();
                              setPostMenuOpen(false);
                            }
                          }}
                        >
                          <button
                            ref={postMenuFirstItemRef}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setPostMenuOpen(false);
                              setPostConfirmOpen(false);
                              setNowMs(Date.now());
                              setScheduleOpen(true);
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left text-xs font-medium text-white/90 transition hover:bg-white/10 focus:bg-white/10 focus:outline-none"
                          >
                            <CalendarClock className="h-3.5 w-3.5 text-white/80" />
                            <span>Jadwalkan...</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {postConfirmOpen && !postingIg && (
                    <div className="mt-2 flex flex-wrap items-start justify-between gap-3 bg-[#161A12] px-3 py-2.5">
                      <div className="min-w-0 flex-1 space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-white/90">
                          <span className="font-semibold text-white">
                            {targetSummaryLabel}
                          </span>
                          <span className="text-white/70">·</span>
                          <span className="text-white/80">
                            {slideSummaryLabel}
                          </span>
                          <span className="text-white/70">·</span>
                          <span className="text-[#B9F005]">Sekarang</span>
                        </div>
                        <p className="line-clamp-2 text-[11px] text-white/70">
                          {draft.caption.trim() || "(tanpa caption)"}
                        </p>
                        {((draft.template === "release" &&
                          draft.releaseLead.length > 180) ||
                          (draft.template === "carousel" &&
                            draft.coverHeadline.length > 110)) && (
                          <p className="text-[11px] font-medium text-amber-300">
                            Teks lead melebihi batas, ukuran teks di slide mengecil
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPostConfirmOpen(false)}
                          className="cursor-pointer bg-white/[0.08] px-2.5 py-1 text-xs font-medium text-white/80 hover:bg-white/15"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPostConfirmOpen(false);
                            void handlePostToInstagram();
                          }}
                          className="cursor-pointer bg-[#FF8E72] px-3 py-1 text-xs font-bold text-[#0C0F0A] hover:bg-[#FF8E72]/90"
                        >
                          Ya, post
                        </button>
                      </div>
                    </div>
                  )}

                  {scheduleOpen && (
                    <div className="absolute bottom-full right-0 z-40 mb-2 w-full max-w-md border border-[#B9F005]/30 bg-[#0C0F0A] p-3.5 shadow-2xl">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#B9F005]">
                          <Clock className="h-3.5 w-3.5" />
                          Jadwalkan ({targetSummaryLabel})
                        </span>
                        <button
                          type="button"
                          onClick={() => setScheduleOpen(false)}
                          className="cursor-pointer px-1 text-xs text-white/70 hover:text-white"
                          title="Tutup jadwal"
                        >
                          ×
                        </button>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <input
                          type="datetime-local"
                          value={scheduledAtInput}
                          disabled={postingIg}
                          onChange={(e) => setScheduledAtInput(e.target.value)}
                          className="flex-1 border border-white/15 bg-[#11140E] px-2.5 py-1 text-xs text-white focus:border-[#B9F005] focus:outline-none"
                        />
                        <Button
                          size="sm"
                          disabled={postingIg || !scheduleConfigured}
                          onClick={handleScheduleToQueue}
                          className="h-7 rounded-none bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
                        >
                          {postingIg ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CalendarClock className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          {postingIg
                            ? igPostStatus || "Menyimpan..."
                            : "Konfirmasi jadwal"}
                        </Button>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: "plus1h", label: "+1 Jam" },
                            { id: "plus3h", label: "+3 Jam" },
                            { id: "tmr12", label: "Besok 12:00" },
                            { id: "tmr19", label: "Besok 19:00" },
                            { id: "sun19", label: "Minggu 19:00" },
                          ] as const
                        ).map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={postingIg}
                            onClick={() => applySchedulePreset(preset.id)}
                            className="border border-white/15 px-2 py-1 text-[10px] text-white/75 transition hover:border-[#B9F005] hover:text-[#B9F005]"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      {smartFreeSlots.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/15 pt-2">
                          <span className="text-[10px] font-semibold text-[#B9F005]/90">
                            Slot Kosong:
                          </span>
                          {smartFreeSlots.map((slot) => (
                            <button
                              key={slot.value}
                              type="button"
                              disabled={postingIg}
                              onClick={() => setScheduledAtInput(slot.value)}
                              className={`border px-2 py-0.5 text-[10px] transition ${
                                scheduledAtInput === slot.value
                                  ? "border-[#B9F005] bg-[#B9F005]/15 text-[#B9F005]"
                                  : "border-white/15 text-white/75 hover:border-[#B9F005]/60 hover:text-white"
                              }`}
                            >
                              {slot.label}
                            </button>
                          ))}
                        </div>
                      )}
                      {scheduleConflictItem && (
                        <p className="mt-2 text-[11px] text-amber-300/90">
                          Perhatian: jam ini berdekatan (&lt;1 jam) dengan jadwal
                          &ldquo;{scheduleConflictItem.title || "Post"}&rdquo;.
                        </p>
                      )}
                      {!scheduleConfigured && (
                        <p className="mt-2 text-[11px] text-amber-300/90">
                          `SOCIAL_QUEUE_WEBHOOK_URL` belum diisi di `.env.local` —
                          pasang Apps Script dulu untuk mengaktifkan antrean.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {actionFeedback && (
              <div
                className={`mt-2 flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium ${
                  actionFeedback.ok
                    ? "bg-white/[0.08] text-white"
                    : "bg-red-500/15 text-red-300"
                }`}
              >
                <span className="min-w-0 flex-1">{actionFeedback.message}</span>
                <div className="flex shrink-0 items-center gap-2">
                  {actionFeedback.undo && (
                    <button
                      type="button"
                      onClick={() => {
                        const fn = actionFeedback.undo?.onUndo;
                        setActionFeedback(null);
                        fn?.();
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-[#B9F005] hover:bg-white/25"
                    >
                      <Undo2 className="h-3 w-3" />
                      <span>{actionFeedback.undo.label}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActionFeedback(null)}
                    className="cursor-pointer text-white/75 hover:text-white"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {postTargetResults &&
            ((postTargetResults.instagram && !postTargetResults.instagram.ok) ||
              (postTargetResults.facebook && !postTargetResults.facebook.ok)) ? (
              <div className="mt-2 space-y-1.5 bg-[#161A12] px-3 py-2.5 text-xs">
                {postTargetResults.instagram && (
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={
                        postTargetResults.instagram.ok
                          ? "text-green-300"
                          : "text-red-300"
                      }
                    >
                      Instagram:{" "}
                      {postTargetResults.instagram.ok ? "Berhasil" : "Gagal"} —{" "}
                      {postTargetResults.instagram.message}
                    </span>
                    {!postTargetResults.instagram.ok && (
                      <button
                        type="button"
                        disabled={postingIg}
                        onClick={() => void handlePostToInstagram("instagram")}
                        className="shrink-0 cursor-pointer bg-white/10 px-2 py-1 text-[11px] font-semibold text-white hover:bg-white/20 disabled:opacity-40"
                      >
                        Coba ulang Instagram
                      </button>
                    )}
                  </div>
                )}
                {postTargetResults.facebook && (
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={
                        postTargetResults.facebook.ok
                          ? "text-green-300"
                          : "text-red-300"
                      }
                    >
                      Facebook Page:{" "}
                      {postTargetResults.facebook.ok ? "Berhasil" : "Gagal"} —{" "}
                      {postTargetResults.facebook.message}
                    </span>
                    {!postTargetResults.facebook.ok && (
                      <button
                        type="button"
                        disabled={postingIg}
                        onClick={() => void handlePostToInstagram("facebook")}
                        className="shrink-0 cursor-pointer bg-white/10 px-2 py-1 text-[11px] font-semibold text-white hover:bg-white/20 disabled:opacity-40"
                      >
                        Coba ulang Facebook Page
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : igPostResult ? (
              <div
                className={`mt-3 px-3.5 py-2.5 text-xs font-medium ${
                  igPostResult.ok
                    ? "bg-green-500/15 text-green-300"
                    : "bg-red-500/15 text-red-300"
                }`}
              >
                {igPostResult.message}
              </div>
            ) : null}
          </div>
        </section>
        </div>
      </main>

      {/* Antrean Jadwal — Right Slide-Over Drawer (Buffer pattern) */}
      {queueDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60"
          onClick={() => setQueueDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#11140E]"
          >
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-4">
              <h2 className="text-xs font-semibold text-white">
                Antrean Jadwal ({scheduleQueue.filter((i) => i.status === "PENDING").length} pending)
              </h2>
              <button
                type="button"
                onClick={() => setQueueDrawerOpen(false)}
                className="cursor-pointer px-2 py-1 text-sm text-white/70 hover:text-white"
                title="Tutup drawer"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <p className="mb-3 text-[11px] text-white/65">
                Otomatis tayang oleh Google Apps Script walaupun laptop mati.
              </p>
              <div className="mb-3 flex items-center justify-between gap-2">
                {scheduleQueue.length > 0 && (
                  <div className="inline-flex items-center bg-[#0C0F0A] p-0.5">
                    {(["list", "grid"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setQueueViewMode(mode)}
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase transition ${
                          queueViewMode === mode
                            ? "bg-[#B9F005] text-[#0C0F0A]"
                            : "text-white/70 hover:text-white"
                        }`}
                      >
                        {mode === "list" ? "List" : "Grid 3-Kolom"}
                      </button>
                    ))}
                  </div>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={loadingScheduleQueue}
                  onClick={fetchScheduleQueue}
                  className="h-7 border-white/15 bg-transparent px-2.5 text-xs text-white hover:bg-white/10"
                >
                  <RefreshCw
                    className={`mr-1 h-3 w-3 ${loadingScheduleQueue ? "animate-spin" : ""}`}
                  />
                  Refresh
                </Button>
              </div>

            {!scheduleConfigured ? (
              <div className="flex flex-col items-center justify-center bg-[#0C0F0A] px-4 py-8 text-center">
                <CalendarClock className="mb-2 h-6 w-6 text-white/70" />
                <p className="text-xs font-medium text-white/85">
                  Google Sheets SocialQueue belum terhubung
                </p>
                <p className="mt-1 text-[11px] text-white/70">
                  Isi <code className="text-white/90">SOCIAL_QUEUE_WEBHOOK_URL</code> di <code className="text-white/90">.env.local</code> &amp; Vercel Env.
                </p>
              </div>
            ) : scheduleQueue.length === 0 ? (
              <div className="flex flex-col items-center justify-center bg-[#0C0F0A] px-4 py-8 text-center">
                <CalendarClock className="mb-2 h-6 w-6 text-white/70" />
                <p className="text-xs font-medium text-white/85">
                  Belum ada jadwal di antrean
                </p>
                <p className="mt-1 text-[11px] text-white/70">
                  Pilih &ldquo;Jadwalkan...&rdquo; di menu tombol Post untuk menambah antrean.
                </p>
              </div>
            ) : queueViewMode === "grid" ? (
              <div className="grid grid-cols-3 gap-1.5">
                <div className="relative aspect-[4/5] overflow-hidden rounded-none border border-[#B9F005]/50 bg-[#0C0F0A]">
                  {draft.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={draft.imageUrl}
                      alt="Draft saat ini"
                      className="h-full w-full object-cover opacity-80"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center p-2 text-center text-[10px] font-bold"
                      style={{
                        backgroundColor: palette.primaryBg,
                        color: palette.primaryText,
                      }}
                    >
                      {draft.coverHeadline || draft.releaseLead || "Draft"}
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-2">
                    <span className="inline-block rounded bg-[#B9F005] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#0C0F0A]">
                      Draft Sekarang
                    </span>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-white">
                      {draft.coverHeadline ||
                        draft.releaseLead ||
                        draft.eventTitle ||
                        draft.quoteText ||
                        "Sedang diedit"}
                    </p>
                  </div>
                </div>
                {scheduleQueue.slice(0, 8).map((item) => {
                  const thumb = item.mediaUrls?.[0];
                  const isVideo =
                    item.type === "reel" ||
                    (thumb && /\.(mp4|mov|webm)(\?|$)/i.test(thumb));
                  const when = new Date(item.scheduledAt);
                  const whenLabel = Number.isNaN(when.getTime())
                    ? ""
                    : when.toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                  return (
                    <div
                      key={item.id}
                      className="relative aspect-[4/5] overflow-hidden bg-[#0C0F0A]"
                    >
                      {thumb && !isVideo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={item.title || "Scheduled post"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-white/70">
                          <Film className="h-5 w-5 text-[#FF8E72]" />
                          <span className="line-clamp-2 text-[10px]">
                            {item.title || item.type}
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            item.status === "PENDING"
                              ? "bg-[#B9F005] text-[#0C0F0A]"
                              : item.status === "POSTED"
                                ? "bg-green-500 text-[#0C0F0A]"
                                : "bg-red-500 text-white"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-1.5">
                        <p className="truncate text-[10px] font-medium text-white">
                          {whenLabel}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {scheduleQueue.slice(0, 8).map((item) => {
                  const when = new Date(item.scheduledAt);
                  const whenLabel = Number.isNaN(when.getTime())
                    ? item.scheduledAt
                    : when.toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 bg-[#0C0F0A] px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                              item.status === "PENDING"
                                ? "bg-[#B9F005]/15 text-[#B9F005]"
                                : item.status === "POSTED"
                                  ? "bg-green-500/15 text-green-300"
                                  : item.status === "FAILED"
                                    ? "bg-red-500/15 text-red-300"
                                    : "bg-white/10 text-white/70"
                            }`}
                          >
                            {item.status}
                          </span>
                          <span className="text-[11px] font-medium text-white/80">
                            {whenLabel}
                          </span>
                          <span className="text-[10px] uppercase text-white/70">
                            • {item.template || item.type}
                            {item.alsoPostToFacebook ? " + FB" : ""}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-white/90">
                          {item.title || "(Tanpa judul)"}
                        </p>
                        {item.error && (
                          <p className="mt-0.5 truncate text-[10px] text-red-300">
                            {item.error}
                          </p>
                        )}
                      </div>
                      {item.status === "PENDING" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={cancellingId === item.id}
                          onClick={() => handleCancelScheduled(item.id)}
                          className="h-7 shrink-0 border-white/15 bg-transparent px-2 text-[11px] text-red-300 hover:border-red-400/50 hover:bg-red-500/10"
                        >
                          {cancellingId === item.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            </div>
          </div>
        </div>
      )}
      {/* Custom Confirm Dialog (replaces all window.confirm) */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          onClick={() => setConfirmDialog(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="studio-confirm-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm border border-white/15 bg-[#11140E] p-5 shadow-2xl"
          >
            <h3
              id="studio-confirm-title"
              className="text-sm font-semibold text-white"
            >
              {confirmDialog.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-white/75">
              {confirmDialog.description}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="cursor-pointer bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/15"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  fn();
                }}
                className={`cursor-pointer px-3 py-1.5 text-xs font-bold ${
                  confirmDialog.destructive
                    ? "bg-red-500 text-white hover:bg-red-400"
                    : "bg-[#B9F005] text-[#0C0F0A] hover:bg-[#B9F005]/90"
                }`}
              >
                {confirmDialog.confirmLabel || "Konfirmasi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal (?) */}
      {shortcutHelpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          onClick={() => setShortcutHelpOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="studio-shortcuts-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm border border-white/15 bg-[#11140E] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3
                id="studio-shortcuts-title"
                className="text-sm font-semibold text-white"
              >
                Shortcut Keyboard
              </h3>
              <button
                type="button"
                onClick={() => setShortcutHelpOpen(false)}
                className="cursor-pointer px-1.5 py-0.5 text-sm text-white/75 hover:text-white"
              >
                ×
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-white/80">Slide sebelumnya</span>
                <kbd className="bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white">
                  ←
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/80">Slide berikutnya</span>
                <kbd className="bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white">
                  →
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/80">Buka / tutup shortcut</span>
                <kbd className="bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white">
                  ?
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/80">Tutup dialog / popover</span>
                <kbd className="bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white">
                  Esc
                </kbd>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
