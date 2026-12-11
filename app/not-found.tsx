import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/ui/button-link";

export default function GlobalNotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-20 text-center">
        <p className="font-heading text-xs font-bold uppercase tracking-widest text-primary">
          404 — Halaman Tidak Ditemukan
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Panggungnya lagi kosong di sini
        </h1>
        <p className="max-w-md text-sm text-muted-foreground sm:text-base">
          Tautan yang kamu tuju mungkin sudah dipindahkan atau belum tersedia.
          Yuk balik ke beranda atau jelajahi rilisan terbaru.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <ButtonLink href="/">Kembali ke Beranda</ButtonLink>
          <Link
            href="/categories"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            Lihat Kategori
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
