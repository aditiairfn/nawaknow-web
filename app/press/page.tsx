import type { Metadata } from "next";
import { FileText, Mail, Send } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Press | Nawaknow Media",
  description:
    "Panduan pengiriman siaran pers (press release), press kit musik, dan akreditasi media Nawaknow Media.",
};

const submissionSteps = [
  {
    icon: Send,
    title: "Format Subjek Email",
    description:
      "Gunakan awalan subjek Press Release - [Nama Artis / Band] untuk rilisan single/album, atau Media Partner - [Nama Event] untuk agenda konser & festival.",
  },
  {
    icon: FileText,
    title: "Kelengkapan Materi",
    description:
      "Sertakan naskah siaran pers, tautan resmi YouTube/Spotify, serta artwork atau press photo resolusi baik (lampiran atau tautan media kit).",
  },
];

export default function PressPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:py-16">
          <header className="mb-10 max-w-2xl space-y-4">
            <Badge variant="secondary">Editorial Desk &amp; Submissions</Badge>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Press &amp; Submissions
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Redaksi Nawaknow Media menerima pengiriman siaran pers, pengumuman
              tur, dan materi rilis terbaru dari musisi independen, label,
              manajemen, serta promotor acara musik di Indonesia.
            </p>
          </header>

          <section className="mb-10 grid gap-5 sm:grid-cols-2">
            {submissionSteps.map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.title}>
                  <CardHeader className="space-y-2">
                    <Icon className="size-5 text-primary" aria-hidden />
                    <CardTitle className="font-heading text-lg">
                      {step.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </section>

          <section className="rounded-2xl border bg-muted/30 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <h2 className="font-heading text-xl font-semibold">
                  Kirim ke Meja Redaksi
                </h2>
                <p className="text-sm text-muted-foreground">
                  Materi yang masuk akan dikurasi untuk rubrik{" "}
                  <strong className="text-foreground">NawRELEASE!</strong> dan{" "}
                  <strong className="text-foreground">
                    Pendar Panggung Lokal
                  </strong>
                  .
                </p>
              </div>
              <a
                href="mailto:nawaknow.id@gmail.com?subject=Press%20Release%20-%20"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Mail className="size-4" aria-hidden />
                nawaknow.id@gmail.com
              </a>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
