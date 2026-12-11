import type { Metadata } from "next";
import Link from "next/link";

import { StaticPage } from "@/components/layout/static-page";

export const metadata: Metadata = {
  title: "About | Nawaknow Media",
  description:
    "Nawaknow, under PT. Danawa Dalu Kreasi, is an Indonesian online music media platform dedicated to promoting local musicians and live music culture.",
};

export default function AboutPage() {
  return (
    <StaticPage
      title="About Nawaknow"
      description="Supporting the growth of Indonesian musicians and local music culture."
    >
      <p className="text-foreground">
        <strong>Nawaknow</strong>, under the umbrella of{" "}
        <strong>PT. Danawa Dalu Kreasi</strong>, is an online music media platform
        dedicated to the promotion and development of Indonesian musicians. We provide
        a strategic platform to introduce musical works and support the growth of the
        local music industry.
      </p>
      <p>
        Through editorial storytelling, weekly gig guides (
        <strong className="font-medium text-foreground">Pendar Panggung Lokal</strong>
        ), new release highlights, and festival coverage, we connect emerging and
        established local artists with audiences, promoters, and creative partners
        across Indonesia.
      </p>
      <p>
        Looking for media partnership, press coverage, or submitting your latest single
        or showcase press release? Visit our{" "}
        <Link
          href="/contact"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Contact &amp; Work With Us
        </Link>{" "}
        page—or explore the latest stories on the{" "}
        <Link
          href="/"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          homepage
        </Link>
        .
      </p>
    </StaticPage>
  );
}
