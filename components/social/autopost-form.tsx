"use client";

import { upload } from "@vercel/blob/client";
import { useState, type FormEvent } from "react";
import { CheckCircle2, Film, ImagePlus, Images, Loader2, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type PostType = "image" | "carousel" | "reel";

export function AutopostForm() {
  const [postType, setPostType] = useState<PostType>("carousel");
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState("");
  const [status, setStatus] = useState<"idle" | "uploading" | "publishing" | "done">("idle");
  const [progressText, setProgressText] = useState("");
  const [error, setError] = useState("");
  const [publishedId, setPublishedId] = useState("");

  function handleFileChange(fileList: FileList | null) {
    if (!fileList) return;
    const picked = Array.from(fileList);
    setFiles(picked);
    setError("");
    setPublishedId("");
    setStatus("idle");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPublishedId("");

    if (files.length === 0) {
      setError("Pilih file gambar atau video terlebih dahulu.");
      return;
    }

    if (postType === "image" && files.length !== 1) {
      setError("Single Image hanya boleh 1 file gambar.");
      return;
    }

    if (postType === "carousel" && (files.length < 2 || files.length > 10)) {
      setError("Carousel harus berisi 2 sampai 10 gambar.");
      return;
    }

    if (postType === "reel" && files.length !== 1) {
      setError("Reels hanya boleh 1 file video (MP4/MOV).");
      return;
    }

    try {
      setStatus("uploading");
      const uploadedUrls: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgressText(`Mengupload file ${i + 1} dari ${files.length}...`);
        const blob = await upload(`ig-autopost/${Date.now()}-${file.name}`, file, {
          access: "public",
          handleUploadUrl: "/api/social/upload",
        });
        uploadedUrls.push(blob.url);
      }

      setStatus("publishing");
      setProgressText(
        postType === "reel"
          ? "Memproses & mempublikasikan Reels ke @nawaknow..."
          : "Mempublikasikan ke Instagram @nawaknow..."
      );

      const body =
        postType === "image"
          ? { type: "image", imageUrl: uploadedUrls[0], caption }
          : postType === "carousel"
            ? { type: "carousel", imageUrls: uploadedUrls, caption }
            : { type: "reel", videoUrl: uploadedUrls[0], caption };

      const res = await fetch("/api/social/instagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        mediaId?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal mempublikasikan ke Instagram.");
      }

      setPublishedId(data.mediaId || "");
      setStatus("done");
      setProgressText("");
      setFiles([]);
      setCaption("");
    } catch (err) {
      setStatus("idle");
      setProgressText("");
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat posting.");
    }
  }

  const isBusy = status === "uploading" || status === "publishing";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-xl">
          1-Click Post ke @nawaknow
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Pilih file dari laptop/HP, tulis caption, lalu klik Publish. File sementara
          otomatis dihapus setelah tayang.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "image", label: "Single Image", icon: ImagePlus },
                { id: "carousel", label: "Carousel (2-10)", icon: Images },
                { id: "reel", label: "Reels (Video)", icon: Film },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = postType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setPostType(opt.id);
                    setFiles([]);
                    setError("");
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-medium transition-colors sm:flex-row sm:text-sm",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="media-files"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center transition-colors hover:border-primary/60"
            >
              <UploadCloud className="size-8 text-muted-foreground" aria-hidden />
              <span className="text-sm font-medium text-foreground">
                {files.length > 0
                  ? `${files.length} file dipilih`
                  : postType === "reel"
                    ? "Pilih 1 file video (MP4 / MOV, max 100MB)"
                    : postType === "carousel"
                      ? "Pilih 2–10 file gambar (JPG / PNG / WebP)"
                      : "Pilih 1 file gambar (JPG / PNG / WebP)"}
              </span>
              {files.length > 0 ? (
                <span className="max-w-full truncate text-xs text-muted-foreground">
                  {files.map((f) => f.name).join(", ")}
                </span>
              ) : null}
              <input
                id="media-files"
                type="file"
                className="sr-only"
                multiple={postType === "carousel"}
                accept={
                  postType === "reel"
                    ? "video/mp4,video/quicktime"
                    : "image/jpeg,image/png,image/webp"
                }
                disabled={isBusy}
                onChange={(e) => handleFileChange(e.target.files)}
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="ig-caption" className="font-medium text-foreground">
                Caption
              </label>
              <span className="text-xs text-muted-foreground">
                {caption.length} / 2200
              </span>
            </div>
            <textarea
              id="ig-caption"
              rows={5}
              maxLength={2200}
              disabled={isBusy}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Tulis caption dan hashtag..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          {error ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          {status === "done" && publishedId ? (
            <div className="flex items-center gap-2 rounded-lg border border-green-500/40 bg-green-500/10 px-3 py-2.5 text-sm text-green-400" role="status">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden />
              <span>
                Berhasil tayang di @nawaknow! (Media ID: <code>{publishedId}</code>)
              </span>
            </div>
          ) : null}

          <Button type="submit" disabled={isBusy} className="w-full">
            {isBusy ? (
              <>
                <Loader2 className="animate-spin" aria-hidden />
                {progressText || "Memproses..."}
              </>
            ) : (
              "Upload & Post to @nawaknow"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
