import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-10">
        <div className="space-y-6">
          <div className="h-64 w-full animate-pulse rounded-xl bg-muted/60 sm:h-80" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="h-32 animate-pulse rounded-xl bg-muted/50" />
            <div className="h-32 animate-pulse rounded-xl bg-muted/50" />
            <div className="hidden h-32 animate-pulse rounded-xl bg-muted/50 lg:block" />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
