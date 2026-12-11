import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/auth/login-form";
import { LoginRedirect } from "@/components/auth/login-redirect";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Login | Nawaknow Media",
  description: "Sign in to Nawaknow Media.",
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="font-heading text-2xl">Sign in</CardTitle>
            <p className="text-sm text-muted-foreground">
              Masuk ke akun Nawaknow Media atau panel redaksi.
            </p>
          </CardHeader>
          <CardContent>
            <LoginRedirect />
            <LoginForm />
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Belum punya akun?{" "}
              <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
                Daftar / Subscribe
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
