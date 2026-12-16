import { randomUUID } from "node:crypto";
import { del } from "@vercel/blob";
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import { isStudioDryRunActive } from "@/lib/studio/dry-run";

export interface ScheduledPostItem {
  id: string;
  scheduledAt: string;
  status: "PENDING" | "PROCESSING" | "POSTED" | "FAILED" | "CANCELLED";
  title: string;
  template: string;
  type: string;
  alsoPostToFacebook: boolean;
  mediaUrls: string[];
  createdAt: string;
  postedAt?: string;
  result?: string;
  error?: string;
}

function getWebhookConfig() {
  const url = process.env.SOCIAL_QUEUE_WEBHOOK_URL?.trim() || "";
  const secret =
    process.env.AUTOPOST_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "";
  return { url, secret };
}

function extractMediaUrls(payload: Record<string, unknown>): string[] {
  const urls: string[] = [];
  if (typeof payload.imageUrl === "string") urls.push(payload.imageUrl);
  if (Array.isArray(payload.imageUrls)) {
    for (const u of payload.imageUrls) {
      if (typeof u === "string") urls.push(u);
    }
  }
  if (typeof payload.videoUrl === "string") urls.push(payload.videoUrl);
  if (typeof payload.coverUrl === "string") urls.push(payload.coverUrl);
  return urls.filter((u) => u.includes(".public.blob.vercel-storage.com/"));
}

async function cleanupBlobs(urls: string[]) {
  const blobUrls = urls.filter((u) =>
    u.includes(".public.blob.vercel-storage.com/")
  );
  if (blobUrls.length === 0) return;
  try {
    await del(blobUrls);
  } catch (err) {
    console.error("[social-schedule] blob cleanup failed:", err);
  }
}

const globalForDryRun = globalThis as unknown as {
  __nawaDryRunScheduleStore?: ScheduledPostItem[];
};
function getDryRunScheduleStore(): ScheduledPostItem[] {
  if (!globalForDryRun.__nawaDryRunScheduleStore) {
    globalForDryRun.__nawaDryRunScheduleStore = [];
  }
  return globalForDryRun.__nawaDryRunScheduleStore;
}

export async function GET() {
  let dryRun = false;
  try {
    dryRun = isStudioDryRunActive();
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "STUDIO_DRY_RUN tidak boleh aktif di production.",
      },
      { status: 500 }
    );
  }

  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  if (dryRun) {
    return NextResponse.json({
      ok: true,
      dryRun: true,
      configured: true,
      items: getDryRunScheduleStore(),
    });
  }

  const { url, secret } = getWebhookConfig();
  if (!url) {
    return NextResponse.json({
      ok: true,
      configured: false,
      items: [] as ScheduledPostItem[],
    });
  }

  try {
    const endpoint = new URL(url);
    endpoint.searchParams.set("action", "list");
    if (secret) endpoint.searchParams.set("secret", secret);

    const res = await fetch(endpoint.toString(), {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
    });
    const data = (await res.json()) as {
      ok?: boolean;
      items?: ScheduledPostItem[];
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return NextResponse.json(
        { error: data.error || "Gagal membaca antrean SocialQueue." },
        { status: 502 }
      );
    }
    return NextResponse.json({
      ok: true,
      configured: true,
      items: Array.isArray(data.items) ? data.items : [],
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal terhubung ke SOCIAL_QUEUE_WEBHOOK_URL.",
      },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  let dryRun = false;
  try {
    dryRun = isStudioDryRunActive();
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "STUDIO_DRY_RUN tidak boleh aktif di production.",
      },
      { status: 500 }
    );
  }

  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  if (dryRun) {
    let body: {
      scheduledAt?: string;
      title?: string;
      template?: string;
      payload?: Record<string, unknown>;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    const scheduledDate = new Date(body.scheduledAt || "");
    if (Number.isNaN(scheduledDate.getTime())) {
      return NextResponse.json(
        { error: "scheduledAt tidak valid." },
        { status: 400 }
      );
    }
    const payloadObj = body.payload || {};
    const mediaUrls: string[] = [];
    if (typeof payloadObj.imageUrl === "string") mediaUrls.push(payloadObj.imageUrl);
    if (Array.isArray(payloadObj.imageUrls)) {
      for (const u of payloadObj.imageUrls) {
        if (typeof u === "string") mediaUrls.push(u);
      }
    }
    if (typeof payloadObj.videoUrl === "string") mediaUrls.push(payloadObj.videoUrl);
    const id = `dryrun-sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    getDryRunScheduleStore().push({
      id,
      scheduledAt: scheduledDate.toISOString(),
      status: "PENDING",
      title: typeof body.title === "string" ? body.title.trim() : "Post Studio",
      template: typeof body.template === "string" ? body.template : "carousel",
      type: typeof payloadObj.type === "string" ? payloadObj.type : "image",
      alsoPostToFacebook: payloadObj.alsoPostToFacebook === true,
      mediaUrls,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({
      ok: true,
      dryRun: true,
      id,
      scheduledAt: scheduledDate.toISOString(),
    });
  }

  const { url, secret } = getWebhookConfig();
  if (!url) {
    return NextResponse.json(
      {
        error:
          "SOCIAL_QUEUE_WEBHOOK_URL belum diset di .env.local / Vercel Env.",
      },
      { status: 500 }
    );
  }

  let body: {
    scheduledAt?: unknown;
    title?: unknown;
    template?: unknown;
    payload?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.scheduledAt !== "string") {
    return NextResponse.json(
      { error: "scheduledAt wajib diisi." },
      { status: 400 }
    );
  }
  const scheduledDate = new Date(body.scheduledAt);
  if (Number.isNaN(scheduledDate.getTime())) {
    return NextResponse.json(
      { error: "Format waktu jadwal tidak valid." },
      { status: 400 }
    );
  }
  if (scheduledDate.getTime() < Date.now() - 60_000) {
    return NextResponse.json(
      { error: "Waktu jadwal harus di masa depan." },
      { status: 400 }
    );
  }

  if (!body.payload || typeof body.payload !== "object") {
    return NextResponse.json(
      { error: "Payload posting tidak valid." },
      { status: 400 }
    );
  }

  const payloadObj = body.payload as Record<string, unknown>;
  const id = `sched_${Date.now()}_${randomUUID().slice(0, 6)}`;
  const mediaUrls = extractMediaUrls(payloadObj);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "follow",
      body: JSON.stringify({
        action: "enqueue",
        secret,
        id,
        scheduledAt: scheduledDate.toISOString(),
        title: typeof body.title === "string" ? body.title.trim() : "",
        template: typeof body.template === "string" ? body.template : "",
        type: typeof payloadObj.type === "string" ? payloadObj.type : "image",
        alsoPostToFacebook: payloadObj.alsoPostToFacebook === true,
        mediaUrls,
        payload: payloadObj,
      }),
    });

    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return NextResponse.json(
        { error: data.error || "Gagal menyimpan jadwal ke SocialQueue." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      id,
      scheduledAt: scheduledDate.toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengirim jadwal ke Apps Script.",
      },
      { status: 502 }
    );
  }
}

export async function DELETE(request: Request) {
  let dryRun = false;
  try {
    dryRun = isStudioDryRunActive();
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "STUDIO_DRY_RUN tidak boleh aktif di production.",
      },
      { status: 500 }
    );
  }

  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  if (dryRun) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() || "";
    if (!id) {
      return NextResponse.json({ error: "id wajib diisi." }, { status: 400 });
    }
    const store = getDryRunScheduleStore();
    const idx = store.findIndex((item) => item.id === id);
    if (idx !== -1) store.splice(idx, 1);
    return NextResponse.json({ ok: true, dryRun: true, id });
  }

  const { url, secret } = getWebhookConfig();
  if (!url) {
    return NextResponse.json(
      { error: "SOCIAL_QUEUE_WEBHOOK_URL belum diset." },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json({ error: "id wajib diisi." }, { status: 400 });
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "follow",
      body: JSON.stringify({
        action: "cancel",
        secret,
        id,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      mediaUrls?: string[];
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return NextResponse.json(
        { error: data.error || "Gagal membatalkan jadwal." },
        { status: 502 }
      );
    }

    if (Array.isArray(data.mediaUrls) && data.mediaUrls.length > 0) {
      await cleanupBlobs(data.mediaUrls);
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal membatalkan jadwal.",
      },
      { status: 502 }
    );
  }
}
