import type { Metadata } from "next";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AdminLoginGate } from "@/components/social/admin-login-gate";
import { AutopostForm } from "@/components/social/autopost-form";
import { getSessionFromCookies } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Instagram Autopost | Nawaknow Media",
  description: "1-click upload dan publish konten ke Instagram @nawaknow.",
  robots: { index: false, follow: false },
};

export default async function AutopostPage() {
  const session = await getSessionFromCookies();
  const isAdmin = session?.role === "admin";

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
          {isAdmin ? <AutopostForm /> : <AdminLoginGate />}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
