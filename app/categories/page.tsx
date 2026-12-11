import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAllCategories } from "@/lib/categories";
import { categoryHref } from "@/lib/category-url";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Categories | Nawaknow Media",
  description:
    "Jelajahi rubrik Nawaknow Media—mulai dari rilisan musik, panggung lokal, sampai isu industri.",
};

export default function CategoriesPage() {
  const categories = getAllCategories();

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:py-14">
          <header className="mb-8 max-w-2xl space-y-2.5 sm:mb-10 sm:space-y-3">
            <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-4xl">
              Categories
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Rubrik dan program editorial Nawaknow Media—rilisan terbaru,
              sorotan skena lokal, dan dinamika industri musik Indonesia.
            </p>
          </header>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Link key={category.slug} href={categoryHref(category.slug)}>
                <Card className="h-full transition-colors hover:bg-muted/50">
                  <CardHeader>
                    <CardTitle className="font-heading text-lg">
                      {category.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {category.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
