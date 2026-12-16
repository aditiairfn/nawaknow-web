import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Ticker skeleton */}
        <div className="border-b border-border bg-card/50">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2">
            <div className="h-5 w-14 animate-pulse bg-muted" />
            <div className="h-3.5 w-2/3 animate-pulse bg-muted/60" />
          </div>
        </div>

        {/* Asymmetric Hero skeleton (8 + 4) */}
        <section className="border-b border-border">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:py-10 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-4 lg:col-span-8">
              <div className="aspect-video w-full animate-pulse bg-muted/60" />
              <div className="h-4 w-28 animate-pulse bg-muted/60" />
              <div className="h-10 w-5/6 animate-pulse bg-muted/70" />
              <div className="h-4 w-2/3 animate-pulse bg-muted/50" />
            </div>
            <div className="space-y-4 lg:col-span-4 lg:border-l lg:border-border lg:pl-8">
              <div className="h-5 w-40 animate-pulse bg-muted/60" />
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="flex gap-3.5 border-t border-border/70 pt-4"
                >
                  <div className="size-24 shrink-0 animate-pulse bg-muted/60" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-20 animate-pulse bg-muted/50" />
                    <div className="h-4 w-full animate-pulse bg-muted/70" />
                    <div className="h-4 w-3/4 animate-pulse bg-muted/60" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* New Releases 4-column square skeleton */}
        <section className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
          <div className="mb-6 h-6 w-44 animate-pulse bg-muted/60" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="space-y-2.5">
                <div className="aspect-square w-full animate-pulse bg-muted/60" />
                <div className="h-3 w-20 animate-pulse bg-muted/50" />
                <div className="h-4 w-5/6 animate-pulse bg-muted/70" />
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
