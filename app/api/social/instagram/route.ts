import { createHash, timingSafeEqual } from "node:crypto";
import { del } from "@vercel/blob";
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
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

export async function POST(request: Request) {
  if (!isAuthorizedByBearer(request)) {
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
    userTags?: unknown;
    slideTags?: unknown;
  };

  const caption =
    typeof payload.caption === "string" ? payload.caption.trim() : undefined;
  const alsoPostToFacebook = payload.alsoPostToFacebook === true;

  const tryPublishFacebook = async (
    fn: () => Promise<{ postId: string }>
  ): Promise<{ fbOk?: boolean; fbPostId?: string; fbError?: string }> => {
    if (!alsoPostToFacebook) return {};
    try {
      const fb = await fn();
      return { fbOk: true, fbPostId: fb.postId };
    } catch (err) {
      return {
        fbOk: false,
        fbError:
          err instanceof Error ? err.message : "Gagal post ke Facebook Page.",
      };
    }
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
      const result = await publishInstagramImage({
        imageUrl,
        caption,
        userTags,
      });
      const fbResult = await tryPublishFacebook(() =>
        publishFacebookPageImage({ imageUrl, caption })
      );
      await cleanupTempBlobs([imageUrl]);
      return NextResponse.json({
        ok: true,
        type: "image",
        ...result,
        ...fbResult,
      });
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
      const result = await publishInstagramCarousel({
        imageUrls,
        caption,
        slideTags,
      });
      const fbResult = await tryPublishFacebook(() =>
        publishFacebookPageCarousel({ imageUrls, caption })
      );
      await cleanupTempBlobs(imageUrls);
      return NextResponse.json({
        ok: true,
        type: "carousel",
        ...result,
        ...fbResult,
      });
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
      const result = await publishInstagramReel({
        videoUrl,
        caption,
        coverUrl,
      });
      const fbResult = await tryPublishFacebook(() =>
        publishFacebookPageVideo({ videoUrl, caption })
      );
      await cleanupTempBlobs(coverUrl ? [videoUrl, coverUrl] : [videoUrl]);
      return NextResponse.json({
        ok: true,
        type: "reel",
        ...result,
        ...fbResult,
      });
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
