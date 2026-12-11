import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "Cookie Notice | Nawaknow Media",
  description:
    "Penjelasan penggunaan cookie dan penyimpanan lokal pada situs Nawaknow Media.",
};

export default function CookieNoticePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
          <header className="mb-10 space-y-3 border-b pb-6">
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Cookie Notice
            </h1>
            <p className="text-sm text-muted-foreground">
              Terakhir diperbarui: 11 Desember 2026 · Nawaknow Media
            </p>
          </header>

          <div className="space-y-6 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-7">
            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Apa Itu Cookie?
              </h2>
              <p>
                Cookie dan penyimpanan lokal browser (<em>local storage</em>)
                adalah file teks kecil yang disimpan di perangkat Anda agar
                situs web dapat mengingat preferensi tampilan dan menjaga fungsi
                navigasi tetap lancar.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Jenis Cookie yang Digunakan
              </h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong className="text-foreground">Cookie Esensial:</strong>{" "}
                  Diperlukan agar fitur dasar situs, sesi admin, dan preferensi
                  persetujuan cookie berfungsi semestinya.
                </li>
                <li>
                  <strong className="text-foreground">
                    Cookie Analitik &amp; Performa:
                  </strong>{" "}
                  Membantu kami memahami rubrik yang paling banyak dibaca agar
                  kurasi konten musik tetap relevan.
                </li>
                <li>
                  <strong className="text-foreground">
                    Cookie Media Pihak Ketiga:
                  </strong>{" "}
                  Dapat muncul ketika Anda memutar atau membuka tautan eksternal
                  seperti YouTube atau Spotify.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Mengatur Preferensi Cookie
              </h2>
              <p>
                Anda dapat menyesuaikan atau menonaktifkan cookie non-esensial
                kapan saja melalui halaman{" "}
                <Link
                  href="/cookie-settings"
                  className="text-foreground underline underline-offset-4"
                >
                  Cookie Settings
                </Link>
                .
              </p>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
