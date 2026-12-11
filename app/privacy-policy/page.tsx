import type { Metadata } from "next";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "Privacy Policy | Nawaknow Media",
  description:
    "Kebijakan Privasi Nawaknow Media (PT. Danawa Dalu Kreasi) terkait pengelolaan data pembaca, pengirim siaran pers, dan mitra.",
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
          <header className="mb-10 space-y-3 border-b pb-6">
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="text-sm text-muted-foreground">
              Terakhir diperbarui: 11 Desember 2026 · PT. Danawa Dalu Kreasi
            </p>
          </header>

          <div className="space-y-6 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-7">
            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                1. Informasi yang Kami Kumpulkan
              </h2>
              <p>
                Nawaknow Media mengumpulkan informasi terbatas yang Anda kirimkan
                secara sukarela melalui email redaksi atau kerja sama ke{" "}
                <a
                  href="mailto:nawaknow.id@gmail.com"
                  className="text-foreground underline underline-offset-4"
                >
                  nawaknow.id@gmail.com
                </a>
                , termasuk nama pengirim, afiliasi label/event, serta materi
                siaran pers yang ditujukan untuk publikasi editorial.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                2. Penggunaan Materi Siaran Pers &amp; Media Kit
              </h2>
              <p>
                Tautan folder media kit atau lampiran internal yang dikirimkan
                kepada tim redaksi hanya digunakan untuk keperluan verifikasi dan
                kurasi pemberitaan. Nawaknow Media tidak membagikan tautan
                folder internal pengirim kepada publik.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                3. Data Teknis &amp; Preferensi Browser
              </h2>
              <p>
                Saat Anda mengakses situs ini, browser dapat menyimpan preferensi
                tampilan atau pengaturan cookie secara lokal untuk menjaga fungsi
                dasar situs berjalan optimal.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                4. Tautan Eksternal
              </h2>
              <p>
                Beberapa artikel dan rubrik Music Wire memuat tautan menuju
                platform pihak ketiga seperti YouTube, Spotify, atau media musik
                eksternal. Kebijakan privasi masing-masing platform tersebut
                berlaku di luar kendali PT. Danawa Dalu Kreasi.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                5. Permintaan Koreksi &amp; Penghapusan Data
              </h2>
              <p>
                Untuk permintaan pembaruan informasi, takedown materi rilis, atau
                pertanyaan seputar privasi, hubungi kami di{" "}
                <a
                  href="mailto:nawaknow.id@gmail.com"
                  className="text-foreground underline underline-offset-4"
                >
                  nawaknow.id@gmail.com
                </a>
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
