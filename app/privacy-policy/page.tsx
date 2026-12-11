import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "Privacy Policy | Nawaknow Media",
  description:
    "Kebijakan Privasi Nawaknow Media (PT. Danawa Dalu Kreasi) sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) dan regulasi Indonesia.",
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
          <header className="mb-10 space-y-3 border-b pb-6">
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Kebijakan Privasi (Privacy Policy)
            </h1>
            <p className="text-sm text-muted-foreground">
              Terakhir diperbarui: 11 Desember 2026 · Pengendali Data: PT. Danawa
              Dalu Kreasi (Nawaknow Media)
            </p>
          </header>

          <div className="space-y-8 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-7">
            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                1. Pendahuluan &amp; Landasan Hukum
              </h2>
              <p>
                Kebijakan Privasi ini menjelaskan bagaimana{" "}
                <strong className="text-foreground">
                  PT. Danawa Dalu Kreasi
                </strong>{" "}
                selaku pengelola platform{" "}
                <strong className="text-foreground">Nawaknow Media</strong>{" "}
                (&ldquo;Kami&rdquo;) memperoleh, mengumpulkan, mengolah,
                menyimpan, menampilkan, dan menghapus Data Pribadi pengguna,
                pembaca, pelanggan buletin (*subscriber*), pengirim siaran pers,
                serta mitra komersial.
              </p>
              <p>
                Pengelolaan Data Pribadi ini disusun dengan mengacu pada
                peraturan perundang-undangan yang berlaku di Republik Indonesia,
                khususnya{" "}
                <strong className="text-foreground">
                  Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data
                  Pribadi (UU PDP)
                </strong>
                ,{" "}
                <strong className="text-foreground">
                  Undang-Undang Nomor 11 Tahun 2008 tentang Informasi dan
                  Transaksi Elektronik
                </strong>{" "}
                beserta perubahannya (termasuk{" "}
                <strong className="text-foreground">
                  UU No. 19 Tahun 2016
                </strong>{" "}
                dan{" "}
                <strong className="text-foreground">UU No. 1 Tahun 2024</strong>
                ), serta{" "}
                <strong className="text-foreground">
                  Peraturan Pemerintah Nomor 71 Tahun 2019 tentang Penyelenggaraan
                  Sistem dan Transaksi Elektronik (PP PSTE)
                </strong>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                2. Data Pribadi yang Kami Kumpulkan
              </h2>
              <p>
                Kami mengumpulkan Data Pribadi secara terbatas dan proporsional
                sesuai tujuan layanan, meliputi:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong className="text-foreground">
                    Data Akun &amp; Langganan (Google OAuth / Registrasi):
                  </strong>{" "}
                  nama tampilan dan alamat surat elektronik (Gmail) yang
                  terverifikasi ketika Anda memilih masuk atau berlangganan
                  melalui fitur &ldquo;Continue with Google&rdquo;. Kami tidak
                  pernah meminta atau menyimpan kata sandi akun Google Anda.
                </li>
                <li>
                  <strong className="text-foreground">
                    Data Korespondensi &amp; Siaran Pers:
                  </strong>{" "}
                  nama pengirim, alamat email, afiliasi label/promotor/agensi,
                  nomor kontak yang Anda cantumkan secara sukarela, serta materi
                  siaran pers atau tautan *media kit* yang dikirimkan ke{" "}
                  <a
                    href="mailto:nawaknow.id@gmail.com"
                    className="text-foreground underline underline-offset-4"
                  >
                    nawaknow.id@gmail.com
                  </a>
                  .
                </li>
                <li>
                  <strong className="text-foreground">
                    Data Teknis, Sesi &amp; Cookie:
                  </strong>{" "}
                  cookie sesi terenkripsi (<code className="text-foreground">HttpOnly</code>)
                  untuk menjaga status login, preferensi persetujuan cookie di
                  peramban lokal, serta data teknis standar (seperti alamat IP,
                  jenis peramban, dan halaman yang diakses) pada log infrastruktur
                  hosting dan penyedia layanan periklanan pihak ketiga.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                3. Dasar Pemrosesan &amp; Tujuan Penggunaan Data
              </h2>
              <p>
                Sesuai <strong className="text-foreground">Pasal 20 UU PDP</strong>
                , setiap pemrosesan Data Pribadi dilakukan berdasarkan: (i)
                persetujuan sah dan eksplisit dari Anda, (ii) pemenuhan
                kewajiban penyediaan layanan yang Anda minta, (iii) kepatuhan
                terhadap kewajiban hukum, dan/atau (iv) kepentingan yang sah
                (*legitimate interest*) untuk menjaga keamanan serta keandalan
                platform.
              </p>
              <p>Data tersebut digunakan semata-mata untuk:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Mengelola daftar pelanggan (*subscriber*) serta mengirimkan
                  informasi rilisan musik, agenda panggung, dan pembaruan
                  editorial Nawaknow Media.
                </li>
                <li>
                  Memverifikasi dan menyusun materi pemberitaan dari siaran pers
                  atau *media kit* yang dikirimkan kepada tim redaksi.
                </li>
                <li>
                  Menjaga keamanan sistem elektronik, mencegah penyalahgunaan
                  akses, serta memenuhi kebutuhan periklanan yang relevan.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                4. Cookie, Iklan Pihak Ketiga &amp; Google AdSense
              </h2>
              <p>
                Situs ini menggunakan cookie esensial untuk autentikasi serta
                dapat menayangkan iklan melalui mitra periklanan seperti{" "}
                <strong className="text-foreground">Google AdSense</strong>{" "}
                maupun sponsor langsung. Penyedia pihak ketiga, termasuk Google,
                dapat menggunakan cookie untuk menayangkan iklan berdasarkan
                kunjungan Anda sebelumnya ke situs ini atau situs lain di
                internet.
              </p>
              <p>
                Anda dapat mengelola preferensi cookie Anda kapan saja melalui
                halaman{" "}
                <Link
                  href="/cookie-settings"
                  className="text-foreground underline underline-offset-4"
                >
                  Cookie Settings
                </Link>{" "}
                atau menonaktifkan iklan yang dipersonalisasi melalui{" "}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground underline underline-offset-4"
                >
                  Google Ads Settings
                </a>
                . Informasi lebih lanjut tersedia di{" "}
                <Link
                  href="/cookie-notice"
                  className="text-foreground underline underline-offset-4"
                >
                  Cookie Notice
                </Link>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                5. Penyimpanan, Keamanan &amp; Transfer Data Lintas Negara
              </h2>
              <p>
                Kami menerapkan langkah pengamanan teknis dan organisasional
                yang wajar sesuai{" "}
                <strong className="text-foreground">Pasal 35 UU PDP</strong>,
                termasuk enkripsi koneksi HTTPS, penandatanganan sesi dengan
                HMAC-SHA256, serta pembatasan akses internal terhadap data
                pelanggan dan *media kit* (tautan folder internal pengirim tidak
                pernah dipublikasikan ke publik).
              </p>
              <p>
                Untuk operasional situs, autentikasi, dan penyimpanan daftar
                pelanggan, sistem kami memanfaatkan infrastruktur penyedia
                layanan cloud global (seperti Vercel Inc. dan Google LLC) yang
                server-nya dapat berlokasi di luar wilayah Republik Indonesia.
                Transfer dan pemrosesan tersebut dilakukan sesuai ketentuan{" "}
                <strong className="text-foreground">Pasal 56 UU PDP</strong>{" "}
                dengan memastikan standar pelindungan data yang memadai.
              </p>
              <p>
                Apabila terjadi kegagalan pelindungan Data Pribadi, Kami akan
                menyampaikan pemberitahuan tertulis sesuai ketentuan{" "}
                <strong className="text-foreground">Pasal 46 UU PDP</strong>{" "}
                paling lambat 3 x 24 jam sejak insiden diketahui.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                6. Jangka Waktu Penyimpanan (Retensi)
              </h2>
              <p>
                Data Pribadi disimpan hanya selama diperlukan untuk memenuhi
                tujuan pengumpulannya, selama Anda masih terdaftar sebagai
                pelanggan, atau sepanjang diwajibkan oleh ketentuan peraturan
                perundang-undangan yang berlaku, setelah itu data akan dihapus
                atau dianonimkan secara aman.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                7. Hak Anda Sebagai Subjek Data (Pasal 4–14 UU PDP)
              </h2>
              <p>
                Berdasarkan UU PDP, Anda berhak untuk:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Meminta kejelasan informasi mengenai identitas, dasar hukum,
                  dan tujuan penggunaan Data Pribadi Anda.
                </li>
                <li>
                  Mengakses dan memperoleh salinan Data Pribadi Anda yang kami
                  simpan.
                </li>
                <li>
                  Memperbaiki, melengkapi, atau memperbarui ketidakakuratan Data
                  Pribadi Anda.
                </li>
                <li>
                  Menarik kembali persetujuan berlangganan (*unsubscribe*) serta
                  meminta pengakhiran pemrosesan, penghapusan, atau pemusnahan
                  Data Pribadi Anda.
                </li>
                <li>
                  Menunda atau membatasi pemrosesan Data Pribadi secara
                  proporsional.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                8. Pelindungan Anak di Ruang Digital
              </h2>
              <p>
                Sesuai <strong className="text-foreground">Pasal 16A UU ITE (UU No. 1 Tahun 2024)</strong>{" "}
                dan <strong className="text-foreground">Pasal 25 UU PDP</strong>,
                layanan pendaftaran/langganan tidak ditujukan untuk anak di bawah
                usia 17 tahun tanpa persetujuan orang tua atau wali yang sah.
                Apabila Anda mengetahui adanya data anak yang terkumpul tanpa
                izin wali, silakan hubungi kami untuk segera dihapus.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                9. Kontak Pelindungan Data &amp; Pengaduan
              </h2>
              <p>
                Untuk menggunakan hak Anda di atas, mengajukan permintaan
                penghapusan data, atau menyampaikan pertanyaan terkait privasi,
                hubungi Pengendali Data kami:
              </p>
              <div className="rounded-xl border bg-card p-4 text-sm">
                <p className="font-medium text-foreground">
                  PT. Danawa Dalu Kreasi — Nawaknow Media
                </p>
                <p>
                  Email:{" "}
                  <a
                    href="mailto:nawaknow.id@gmail.com"
                    className="text-foreground underline underline-offset-4"
                  >
                    nawaknow.id@gmail.com
                  </a>
                </p>
              </div>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
