import { createHash, timingSafeEqual } from "node:crypto";
import { del } from "@vercel/blob";
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import {
  isStudioDryRunActive,
  parseDryRunScenario,
} from "@/lib/studio/dry-run";
import {
  type InstagramUserTag,
  publishFacebookPageCarousel,
  publishFacebookPageImage,
  publishFacebookPageVideo,
  publishInstagramCarousel,
  publishInstagramImage,
  publishInstagramReel,
} from "@/lib/instagram";

function isAuthorizedByBearer(request: Request): boolean {
  const secret =
    process.env.AUTOPOST_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (!secret) return false;

  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return false;

  const token = authHeader.slice(7).trim();
  if (!token) return false;

  const a = createHash("sha256").update(token).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}

function isPublicHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

async function cleanupTempBlobs(urls: string[]) {
  const blobUrls = urls.filter((u) =>
    u.includes(".public.blob.vercel-storage.com/")
  );
  if (blobUrls.length === 0) return;
  try {
    await del(blobUrls);
  } catch (err) {
    console.error("[instagram-autopost] blob cleanup failed:", err);
  }
}

export const maxDuration = 300;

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

  const isCronBearer = isAuthorizedByBearer(request);
  if (!isCronBearer) {
    const auth = await requireAdmin();
    if ("errorResponse" in auth) return auth.errorResponse;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

function sanitizeUserTags(raw: unknown): InstagramUserTag[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const tags: InstagramUserTag[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const username = item.trim().replace(/^@+/, "");
      if (username) tags.push({ username });
    } else if (item && typeof item === "object" && "username" in item) {
      const obj = item as { username?: unknown; x?: unknown; y?: unknown };
      const username =
        typeof obj.username === "string"
          ? obj.username.trim().replace(/^@+/, "")
          : "";
      if (username) {
        tags.push({
          username,
          ...(typeof obj.x === "number" ? { x: obj.x } : {}),
          ...(typeof obj.y === "number" ? { y: obj.y } : {}),
        });
      }
    }
  }
  return tags.length > 0 ? tags : undefined;
}

  const payload = body as {
    type?: unknown;
    caption?: unknown;
    imageUrl?: unknown;
    imageUrls?: unknown;
    videoUrl?: unknown;
    coverUrl?: unknown;
    alsoPostToFacebook?: unknown;
    targets?: { instagram?: unknown; facebook?: unknown };
    userTags?: unknown;
    slideTags?: unknown;
  };

  const caption =
    typeof payload.caption === "string" ? payload.caption.trim() : undefined;
  const alsoPostToFacebook = payload.alsoPostToFacebook === true;
  const targetInstagram =
    payload.targets && typeof payload.targets.instagram === "boolean"
      ? payload.targets.instagram
      : true;
  const targetFacebook =
    payload.targets && typeof payload.targets.facebook === "boolean"
      ? payload.targets.facebook
      : alsoPostToFacebook;

  if (!targetInstagram && !targetFacebook) {
    return NextResponse.json(
      { error: "Pilih minimal satu tujuan posting (Instagram atau Facebook Page)." },
      { status: 400 }
    );
  }

  const publishTargets = async (
    igFn: () => Promise<{ mediaId: string }>,
    fbFn: () => Promise<{ postId: string }>,
    blobUrls: string[]
  ) => {
    if (dryRun) {
      const scenario = parseDryRunScenario(caption);
      if (scenario === "total_fail") {
        return NextResponse.json(
          {
            ok: false,
            dryRun: true,
            igOk: targetInstagram ? false : undefined,
            igError: targetInstagram
              ? "Simulasi gagal Instagram ([uji-gagal-total])."
              : undefined,
            fbOk: targetFacebook ? false : undefined,
            fbError: targetFacebook
              ? "Simulasi gagal Facebook Page ([uji-gagal-total])."
              : undefined,
            error: "Simulasi gagal total ([uji-gagal-total]).",
          },
          { status: 502 }
        );
      }

      const igOk =
        targetInstagram && scenario !== "ig_fail";
      const igError =
        targetInstagram && scenario === "ig_fail"
          ? "Simulasi gagal Instagram ([uji-ig-gagal])."
          : undefined;
      const fbOk =
        targetFacebook && scenario !== "fb_fail";
      const fbError =
        targetFacebook && scenario === "fb_fail"
          ? "Simulasi gagal Facebook Page ([uji-fb-gagal])."
          : undefined;

      const anySucceeded = (targetInstagram && igOk) || (targetFacebook && fbOk);
      if (!anySucceeded) {
        return NextResponse.json(
          {
            ok: false,
            dryRun: true,
            igOk: targetInstagram ? false : undefined,
            igError,
            fbOk: targetFacebook ? false : undefined,
            fbError,
            error: igError || fbError || "Simulasi gagal.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        dryRun: true,
        type: payload.type,
        mediaId: igOk ? `dryrun-ig-${Date.now()}` : undefined,
        igOk: targetInstagram ? igOk : undefined,
        igError,
        fbOk: targetFacebook ? fbOk : undefined,
        fbPostId: fbOk ? `dryrun-fb-${Date.now()}` : undefined,
        fbError,
      });
    }

    let igOk = false;
    let mediaId: string | undefined;
    let igError: string | undefined;
    let fbOk = false;
    let fbPostId: string | undefined;
    let fbError: string | undefined;

    if (targetInstagram) {
      try {
        const res = await igFn();
        igOk = true;
        mediaId = res.mediaId;
      } catch (err) {
        igError =
          err instanceof Error ? err.message : "Gagal post ke Instagram.";
      }
    }

    if (targetFacebook) {
      try {
        const res = await fbFn();
        fbOk = true;
        fbPostId = res.postId;
      } catch (err) {
        fbError =
          err instanceof Error ? err.message : "Gagal post ke Facebook Page.";
      }
    }

    const allSucceeded =
      (!targetInstagram || igOk) && (!targetFacebook || fbOk);
    if (allSucceeded) {
      await cleanupTempBlobs(blobUrls);
    }

    const anySucceeded =
      (targetInstagram && igOk) || (targetFacebook && fbOk);
    if (!anySucceeded || (isCronBearer && !allSucceeded)) {
      return NextResponse.json(
        {
          ok: false,
          igOk: targetInstagram ? igOk : undefined,
          igError,
          fbOk: targetFacebook ? fbOk : undefined,
          fbPostId,
          fbError,
          error: igError || fbError || "Gagal mempublikasikan.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      type: payload.type,
      mediaId,
      igOk: targetInstagram ? igOk : undefined,
      igError,
      fbOk: targetFacebook ? fbOk : undefined,
      fbPostId,
      fbError,
    });
  };

  try {
    if (payload.type === "image") {
      if (!isPublicHttpsUrl(payload.imageUrl)) {
        return NextResponse.json(
          { error: "imageUrl must be a valid public https:// URL." },
          { status: 400 }
        );
      }
      const imageUrl = payload.imageUrl.trim();
      const userTags = sanitizeUserTags(payload.userTags);
      return await publishTargets(
        () => publishInstagramImage({ imageUrl, caption, userTags }),
        () => publishFacebookPageImage({ imageUrl, caption }),
        [imageUrl]
      );
    }

    if (payload.type === "carousel") {
      if (
        !Array.isArray(payload.imageUrls) ||
        payload.imageUrls.length < 2 ||
        payload.imageUrls.length > 10 ||
        !payload.imageUrls.every(isPublicHttpsUrl)
      ) {
        return NextResponse.json(
          {
            error:
              "imageUrls must be an array of 2 to 10 valid public https:// URLs.",
          },
          { status: 400 }
        );
      }
      const imageUrls = payload.imageUrls.map((u) => u.trim());
      const slideTags = Array.isArray(payload.slideTags)
        ? payload.slideTags.map((st) => sanitizeUserTags(st) ?? [])
        : undefined;
      return await publishTargets(
        () => publishInstagramCarousel({ imageUrls, caption, slideTags }),
        () => publishFacebookPageCarousel({ imageUrls, caption }),
        imageUrls
      );
    }

    if (payload.type === "reel") {
      if (!isPublicHttpsUrl(payload.videoUrl)) {
        return NextResponse.json(
          { error: "videoUrl must be a valid public https:// URL." },
          { status: 400 }
        );
      }
      const videoUrl = payload.videoUrl.trim();
      const coverUrl = isPublicHttpsUrl(payload.coverUrl)
        ? payload.coverUrl.trim()
        : undefined;
      return await publishTargets(
        () => publishInstagramReel({ videoUrl, caption, coverUrl }),
        () => publishFacebookPageVideo({ videoUrl, caption }),
        coverUrl ? [videoUrl, coverUrl] : [videoUrl]
      );
    }

    return NextResponse.json(
      { error: "type must be one of: image, carousel, reel." },
      { status: 400 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to publish to Instagram.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
