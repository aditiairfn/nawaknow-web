import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

type StaticPageProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
};

export function StaticPage({
  eyebrow = "Nawaknow Media",
  title,
  description,
  children,
}: StaticPageProps) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:py-16">
          <header className="mb-10 space-y-3 border-b border-border pb-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              {eyebrow}
            </p>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-5xl">
              {title}
            </h1>
            {description ? (
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {description}
              </p>
            ) : null}
          </header>
          <div className="space-y-6 font-serif text-base leading-[1.8] text-muted-foreground sm:text-[1.0625rem]">
            {children}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
