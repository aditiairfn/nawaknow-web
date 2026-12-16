import type { Metadata } from "next";
import { Mail } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "Press | Nawaknow Media",
  description:
    "Panduan pengiriman siaran pers (press release), press kit musik, dan akreditasi media Nawaknow Media.",
};

const submissionSteps = [
  {
    step: "Subjek Email",
    title: "Format Penamaan Rilis & Event",
    description:
      "Gunakan awalan subjek Press Release - [Nama Artis / Band] untuk rilisan single/album, atau Media Partner - [Nama Event] untuk agenda konser & festival.",
  },
  {
    step: "Materi Press Kit",
    title: "Naskah, Audio, & Visual",
    description:
      "Sertakan naskah siaran pers, tautan resmi YouTube/Spotify, serta artwork atau press photo resolusi baik (lampiran atau tautan media kit).",
  },
];

export default function PressPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:py-16">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <header className="space-y-6 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
                Editorial Desk &amp; Submissions
              </p>
              <h1 className="font-heading text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
                Press &amp; Submissions.
              </h1>
              <p className="max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
                Redaksi Nawaknow Media menerima pengiriman siaran pers,
                pengumuman tur, dan materi rilis terbaru dari musisi
                independen, label, manajemen, serta promotor acara musik di
                Indonesia.
              </p>
              <div className="pt-2">
                <a
                  href="mailto:nawaknow.id@gmail.com?subject=Press%20Release%20-%20"
                  className="inline-flex items-center gap-2 bg-primary px-5 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Mail className="size-4" aria-hidden />
                  nawaknow.id@gmail.com
                </a>
              </div>
            </header>

            <div className="lg:col-span-7">
              <div className="border-b border-border pb-3">
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Panduan Pengiriman
                </h2>
              </div>

              <div className="divide-y divide-border">
                {submissionSteps.map((item) => (
                  <article key={item.title} className="py-8 first:pt-6">
                    <div className="grid gap-4 sm:grid-cols-12 sm:gap-6">
                      <div className="sm:col-span-4">
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                          {item.step}
                        </span>
                      </div>
                      <div className="space-y-2.5 sm:col-span-8">
                        <h3 className="font-heading text-2xl font-bold leading-snug tracking-tight">
                          {item.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-4 border-t border-border pt-8 text-sm text-muted-foreground">
                Materi yang masuk akan dikurasi untuk rubrik{" "}
                <strong className="text-foreground">NawRELEASE!</strong> dan{" "}
                <strong className="text-foreground">
                  Pendar Panggung Lokal
                </strong>
                .
              </div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
