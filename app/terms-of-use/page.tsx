import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "Terms Of Use | Nawaknow Media",
  description:
    "Syarat dan Ketentuan Penggunaan Nawaknow Media (PT. Danawa Dalu Kreasi) sesuai UU Hak Cipta, UU ITE, UU Pers, dan hukum Republik Indonesia.",
};

export default function TermsOfUsePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
          <header className="mb-10 space-y-3 border-b pb-6">
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Syarat &amp; Ketentuan Penggunaan (Terms Of Use)
            </h1>
            <p className="text-sm text-muted-foreground">
              Terakhir diperbarui: 11 Desember 2026 · PT. Danawa Dalu Kreasi
              (Nawaknow Media)
            </p>
          </header>

          <div className="space-y-8 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-7">
            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                1. Penerimaan Ketentuan
              </h2>
              <p>
                Dengan mengakses, membaca, mengirimkan materi, atau mendaftar di
                situs{" "}
                <strong className="text-foreground">Nawaknow Media</strong> yang
                dikelola oleh{" "}
                <strong className="text-foreground">
                  PT. Danawa Dalu Kreasi
                </strong>{" "}
                (&ldquo;Kami&rdquo;), Anda menyatakan telah membaca, memahami,
                dan setuju untuk terikat pada Syarat dan Ketentuan Penggunaan ini
                serta{" "}
                <Link
                  href="/privacy-policy"
                  className="text-foreground underline underline-offset-4"
                >
                  Kebijakan Privasi
                </Link>{" "}
                kami. Apabila Anda tidak menyetujui bagian mana pun dari
                ketentuan ini, harap hentikan akses terhadap situs ini.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                2. Hak Kekayaan Intelektual &amp; Konten Editorial
              </h2>
              <p>
                Seluruh merek dagang, logo, desain tata letak, kode sumber,
                tulisan orisinal, dan kurasi editorial Nawaknow Media dilindungi
                oleh{" "}
                <strong className="text-foreground">
                  Undang-Undang Nomor 28 Tahun 2014 tentang Hak Cipta (UU Hak
                  Cipta)
                </strong>
                . Anda dilarang menggandakan, mendistribusikan ulang secara
                komersial, atau melakukan *scraping* sistematis terhadap konten
                orisinal kami tanpa izin tertulis dari PT. Danawa Dalu Kreasi.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                3. Pengutipan Berita, Agregasi RSS &amp; Atribusi Sumber
              </h2>
              <p>
                Sebagian konten pada situs ini—termasuk rubrik{" "}
                <strong className="text-foreground">Music Wire (RSS)</strong>{" "}
                serta rangkuman berita musik—merupakan pelaporan peristiwa
                aktual, rangkuman kuratorial, dan/atau tautan rujukan yang
                mengacu pada publikasi media musik eksternal maupun siaran pers
                resmi.
              </p>
              <p>
                Praktik pengutipan dan pelaporan berita tersebut dijalankan
                berdasarkan prinsip pembatasan hak cipta dalam{" "}
                <strong className="text-foreground">
                  Pasal 43 huruf c dan Pasal 44 ayat (1) UU No. 28 Tahun 2014
                </strong>{" "}
                yang mengizinkan pengutipan atau pengambilan berita aktual
                dengan syarat{" "}
                <strong className="text-foreground">
                  mencantumkan nama media/sumber secara lengkap dan menyediakan
                  tautan langsung ke sumber aslinya
                </strong>
                , serta tidak dimaksudkan untuk merugikan kepentingan ekonomi
                yang wajar dari pemegang hak cipta asli.
              </p>
              <p>
                Seluruh hak cipta atas foto promosi (*press photo*), sampul
                album (*artwork*), video musik, dan artikel asli pada media
                eksternal tetap sepenuhnya menjadi milik masing-masing musisi,
                label rekaman, fotografer, jurnalis, atau penerbit terkait.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                4. Pengiriman Siaran Pers &amp; Materi Promosi
              </h2>
              <p>
                Dengan mengirimkan siaran pers, materi audio/visual, foto
                promosi, atau tautan *media kit* ke{" "}
                <a
                  href="mailto:nawaknow.id@gmail.com"
                  className="text-foreground underline underline-offset-4"
                >
                  nawaknow.id@gmail.com
                </a>
                , pengirim menyatakan dan menjamin bahwa:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Pengirim adalah pemilik sah atau telah memperoleh izin resmi
                  dari pemegang hak cipta atas seluruh teks, foto, dan materi
                  yang disertakan.
                </li>
                <li>
                  Pengirim memberikan lisensi non-eksklusif, bebas royalti kepada
                  Nawaknow Media untuk menayangkan, menyunting, merangkum, dan
                  mempromosikan materi tersebut sesuai gaya bahasa redaksi.
                </li>
                <li>
                  Materi yang dikirim tidak mengandung unsur pelanggaran hak
                  cipta pihak ketiga, pencemaran nama baik, hoaks, atau konten
                  yang melanggar{" "}
                  <strong className="text-foreground">
                    UU ITE (UU No. 11 Tahun 2008 jo. UU No. 19 Tahun 2016 jo. UU
                    No. 1 Tahun 2024)
                  </strong>
                  .
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                5. Prosedur Keberatan, Hak Jawab &amp; Notice and Takedown
              </h2>
              <p>
                Kami menghormati hak kekayaan intelektual, hak privasi, serta
                prinsip{" "}
                <strong className="text-foreground">
                  Hak Jawab dan Hak Koreksi (Pasal 5 ayat (2) UU No. 40 Tahun
                  1999 tentang Pers)
                </strong>
                . Apabila Anda adalah pemegang hak cipta, penerbit media,
                musisi, atau pihak terkait yang keberatan atas penayangan
                kutipan, gambar, tautan, atau informasi tertentu pada situs ini,
                silakan kirimkan pemberitahuan tertulis ke{" "}
                <a
                  href="mailto:nawaknow.id@gmail.com"
                  className="text-foreground underline underline-offset-4"
                >
                  nawaknow.id@gmail.com
                </a>{" "}
                dengan menyertakan:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Identitas pemohon dan bukti kepemilikan/kewenangan hak.</li>
                <li>
                  URL spesifik halaman Nawaknow Media yang dipermasalahkan.
                </li>
                <li>
                  Keterangan singkat apakah Anda meminta koreksi atribusi,
                  hak jawab, atau penghapusan (*takedown*) konten tersebut.
                </li>
              </ul>
              <p>
                Kami berkomitmen meninjau dan menindaklanjuti setiap permintaan
                yang valid secara itikad baik dalam waktu maksimal{" "}
                <strong className="text-foreground">2 x 24 jam kerja</strong>.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                6. Konten Bersponsor &amp; Periklanan
              </h2>
              <p>
                Sesuai prinsip transparansi dalam{" "}
                <strong className="text-foreground">
                  UU No. 8 Tahun 1999 tentang Perlindungan Konsumen
                </strong>{" "}
                dan etika periklanan Indonesia, materi iklan, advertorial, atau
                penempatan sponsor komersial akan diberi penanda yang jelas
                (seperti label <em>Sponsored</em> atau <em>Advertisement</em>).
                Tanggung jawab atas produk, layanan, atau acara yang diiklankan
                sepenuhnya berada pada pihak pengiklan atau penyelenggara.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                7. Batasan Tanggung Jawab (Disclaimer)
              </h2>
              <p>
                Informasi jadwal konser, harga tiket, *lineup* acara, tautan
                *streaming*, serta berita dari umpan RSS pihak ketiga disajikan
                &ldquo;sebagaimana adanya&rdquo; berdasarkan informasi publik
                yang tersedia saat publikasi. PT. Danawa Dalu Kreasi tidak
                menjamin kelengkapan atau ketiadaan perubahan mendadak dari
                promotor maupun situs pihak ketiga, serta tidak bertanggung
                jawab atas kerugian langsung maupun tidak langsung yang timbul
                dari penggunaan informasi atau situs eksternal tersebut.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                8. Perubahan Ketentuan, Hukum yang Berlaku &amp; Sengketa
              </h2>
              <p>
                Kami berhak memperbarui Syarat dan Ketentuan ini sewaktu-waktu
                sesuai perkembangan layanan dan regulasi. Ketentuan ini diatur
                dan ditafsirkan berdasarkan{" "}
                <strong className="text-foreground">
                  Hukum Negara Republik Indonesia
                </strong>
                . Segala perselisihan yang timbul akan diupayakan terlebih dahulu
                melalui musyawarah untuk mufakat dalam itikad baik sebelum
                ditempuh melalui mekanisme hukum yang berwenang di Indonesia.
              </p>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
