"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STORAGE_KEY = "nawaknow-cookie-consent";

export default function CookieSettingsPage() {
  const [analytics, setAnalytics] = useState(true);
  const [personalization, setPersonalization] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          analytics?: boolean;
          personalization?: boolean;
        };
        if (typeof parsed.analytics === "boolean") setAnalytics(parsed.analytics);
        if (typeof parsed.personalization === "boolean") {
          setPersonalization(parsed.personalization);
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function savePreferences(nextAnalytics: boolean, nextPersonalization: boolean) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          essential: true,
          analytics: nextAnalytics,
          personalization: nextPersonalization,
          updatedAt: new Date().toISOString(),
        })
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      // ignore storage errors
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
          <header className="mb-10 space-y-3 border-b pb-6">
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Cookie Settings
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Kelola preferensi cookie Anda di Nawaknow Media. Baca penjelasan
              lengkap di{" "}
              <Link
                href="/cookie-notice"
                className="text-foreground underline underline-offset-4"
              >
                Cookie Notice
              </Link>
              .
            </p>
          </header>

          <div className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                <CardTitle className="font-heading text-lg">
                  Cookie Esensial
                </CardTitle>
                <span className="text-xs font-medium text-primary">
                  Selalu Aktif
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Diperlukan agar navigasi situs, pencarian, dan preferensi
                  cookie Anda berjalan normal.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                <CardTitle className="font-heading text-lg">
                  Cookie Analitik
                </CardTitle>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  aria-label="Aktifkan cookie analitik"
                  className="size-4 accent-primary"
                />
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Membantu redaksi memahami topik musik dan rubrik yang paling
                  diminati pembaca.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                <CardTitle className="font-heading text-lg">
                  Cookie Preferensi Konten
                </CardTitle>
                <input
                  type="checkbox"
                  checked={personalization}
                  onChange={(e) => setPersonalization(e.target.checked)}
                  aria-label="Aktifkan cookie preferensi konten"
                  className="size-4 accent-primary"
                />
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Menyimpan preferensi tampilan dan pengaturan pembaca selama
                  berkunjung di situs Nawaknow Media.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => savePreferences(analytics, personalization)}
            >
              Simpan Preferensi
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAnalytics(true);
                setPersonalization(true);
                savePreferences(true, true);
              }}
            >
              Terima Semua
            </Button>
            {saved ? (
              <span className="text-sm font-medium text-primary">
                Preferensi cookie tersimpan.
              </span>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
