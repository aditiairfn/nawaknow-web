"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function FooterSubscribeForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setStatus("error");
        setMessage(data.error || "Gagal mendaftar. Coba lagi.");
        return;
      }

      setStatus("success");
      setMessage("Berhasil! Email kamu sudah masuk daftar newsletter.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Koneksi bermasalah. Coba lagi.");
    }
  }

  return (
    <div className="space-y-2 pt-2">
      <p className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
        Newsletter
      </p>
      <form onSubmit={handleSubmit} className="flex max-w-sm gap-2">
        <Input
          type="email"
          name="email"
          aria-label="Email untuk newsletter"
          placeholder="Email kamu..."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={status === "loading"}
          required
          className="h-9 bg-background text-sm"
        />
        <Button
          type="submit"
          size="sm"
          disabled={status === "loading"}
          className="h-9 shrink-0 px-4"
        >
          {status === "loading" ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            "Subscribe"
          )}
        </Button>
      </form>
      {message ? (
        <p
          className={
            status === "success"
              ? "text-xs text-emerald-500"
              : "text-xs text-destructive"
          }
          role="status"
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
