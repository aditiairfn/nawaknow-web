import type { Metadata } from "next";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "Terms Of Use | Nawaknow Media",
  description:
    "Ketentuan penggunaan situs, hak cipta konten editorial, dan aturan pengiriman materi ke Nawaknow Media.",
};

export default function TermsOfUsePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
          <header className="mb-10 space-y-3 border-b pb-6">
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Terms Of Use
            </h1>
            <p className="text-sm text-muted-foreground">
              Terakhir diperbarui: 11 Desember 2026 · PT. Danawa Dalu Kreasi
            </p>
          </header>

          <div className="space-y-6 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-7">
            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                1. Penerimaan Ketentuan
              </h2>
              <p>
                Dengan mengakses situs Nawaknow Media yang dikelola oleh PT.
                Danawa Dalu Kreasi, Anda menyetujui ketentuan penggunaan yang
                berlaku di halaman ini.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                2. Hak Cipta &amp; Konten Editorial
              </h2>
              <p>
                Seluruh tulisan editorial, rangkuman rilisan, dan identitas
                visual Nawaknow Media dilindungi hak cipta. Materi press photo
                atau artwork rilisan tetap menjadi hak milik masing-masing
                musisi, label, atau pemegang hak cipta terkait dan digunakan
                untuk tujuan pemberitaan serta promosi musik.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                3. Pengiriman Siaran Pers
              </h2>
              <p>
                Dengan mengirimkan materi siaran pers ke{" "}
                <a
                  href="mailto:nawaknow.id@gmail.com"
                  className="text-foreground underline underline-offset-4"
                >
                  nawaknow.id@gmail.com
                </a>
                , pengirim menyatakan memiliki hak untuk mempublikasikan teks dan
                gambar sampul yang disertakan, serta memberikan izin kepada
                redaksi untuk menyunting atau merangkumnya sesuai gaya bahasa
                Nawaknow Media.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                4. Batasan Tanggung Jawab
              </h2>
              <p>
                Informasi jadwal konser, tautan streaming, dan berita RSS
                eksternal disajikan sebagaimana adanya berdasarkan sumber resmi
                yang tersedia dan dapat berubah sewaktu-waktu tanpa
                pemberitahuan sebelumnya dari penyelenggara atau pihak ketiga.
              </p>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
