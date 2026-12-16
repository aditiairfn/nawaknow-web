import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";

import { Providers } from "@/components/providers";
import "./globals.css";

const apfelGrotezk = localFont({
  src: [
    {
      path: "../public/fonts/ApfelGrotezk-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/ApfelGrotezk-Mittel.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../public/fonts/ApfelGrotezk-Fett.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../public/fonts/ApfelGrotezk-Satt.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-heading",
  display: "swap",
  preload: false,
});

const switzer = localFont({
  src: "../public/fonts/Switzer-Variable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-switzer",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
  },
  ...(adsenseClientId
    ? { other: { "google-adsense-account": adsenseClientId } }
    : {}),
  title: "Nawaknow Media | Music, Culture & Pendar Panggung Lokal",
  description:
    "Media independen musik dan kultur di Indonesia — jadwal konser Pendar Panggung Lokal, liputan festival, dan kolaborasi kreatif.",
  openGraph: {
    siteName: "Nawaknow Media",
    locale: "id_ID",
    type: "website",
    title: "Nawaknow Media | Music, Culture & Pendar Panggung Lokal",
    description:
      "Media independen musik dan kultur di Indonesia — jadwal konser Pendar Panggung Lokal, liputan festival, dan kolaborasi kreatif.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nawaknow Media | Music, Culture & Pendar Panggung Lokal",
    description:
      "Media independen musik dan kultur di Indonesia — jadwal konser Pendar Panggung Lokal, liputan festival, dan kolaborasi kreatif.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${apfelGrotezk.variable} ${switzer.variable} dark h-full antialiased`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://lh3.googleusercontent.com"
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {adsenseClientId ? (
          <Script
            id="adsense-init"
            async
            strategy="lazyOnload"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}`}
            crossOrigin="anonymous"
          />
        ) : null}
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
