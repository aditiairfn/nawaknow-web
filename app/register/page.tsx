import type { Metadata } from "next";
import Link from "next/link";

import { RegisterForm } from "@/components/auth/register-form";
import { RegisterRedirect } from "@/components/auth/register-redirect";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Subscribe | Nawaknow Media",
  description: "Daftar dan berlangganan kabar rilisan musik serta agenda konser Nawaknow Media.",
};

export default function RegisterPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="font-heading text-2xl">Subscribe Nawaknow</CardTitle>
            <p className="text-sm text-muted-foreground">
              Daftar pakai akun Gmail untuk mendapatkan kabar rilisan terbaru dan
              jadwal konser Pendar Panggung Lokal.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <RegisterRedirect />
            <a
              href="/api/auth/google"
              className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Continue with Google
            </a>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Atau daftar manual</span>
              </div>
            </div>
            <RegisterForm />
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Sudah punya akun?{" "}
              <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
                Sign in
              </Link>
              {" · "}
              <Link href="/" className="underline-offset-4 hover:underline">
                Kembali ke beranda
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
