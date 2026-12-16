import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import { isStudioDryRunActive } from "@/lib/studio/dry-run";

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

  const body = (await request.json()) as HandleUploadBody & {
    dryRunFilename?: string;
  };

  if (dryRun) {
    const auth = await requireAdmin();
    if ("errorResponse" in auth) return auth.errorResponse;
    const safeName = (body.dryRunFilename || `dryrun-${Date.now()}.jpg`).replace(
      /[^a-zA-Z0-9._/-]/g,
      "-"
    );
    return NextResponse.json({
      ok: true,
      dryRun: true,
      url: `https://dry-run.local/${safeName}`,
    });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const auth = await requireAdmin();
        if ("errorResponse" in auth) {
          throw new Error("Unauthorized");
        }

        return {
          allowedContentTypes: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "video/mp4",
            "video/quicktime",
          ],
          maximumSizeInBytes: 100 * 1024 * 1024, // 100MB max (Reels / Carousel)
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // No-op: publishing is triggered immediately by /autopost
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Upload token failed";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
