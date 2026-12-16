"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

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
        setMessage(data.error || "Gagal berlangganan. Silakan coba lagi.");
        return;
      }

      setStatus("success");
      setMessage("Berhasil! Terima kasih sudah berlangganan.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Gangguan jaringan. Silakan coba lagi.");
    }
  }

  return (
    <div className="space-y-3">
      <h2 className="font-heading text-xs font-semibold uppercase tracking-widest text-foreground">
        Newsletter
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Rilisan lokal mingguan, jadwal gigs, dan sorotan musik independen langsung ke inbox kamu.
      </p>
      <form
        onSubmit={handleSubmit}
        className="flex items-center rounded-lg border border-border bg-background p-1 transition-colors focus-within:border-primary"
      >
        <input
          type="email"
          name="email"
          aria-label="Email untuk newsletter"
          placeholder="Masukkan email kamu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={status === "loading"}
          required
          className="h-9 min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {status === "loading" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <>
              Langganan
              <ArrowRight className="size-3.5" aria-hidden />
            </>
          )}
        </button>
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
