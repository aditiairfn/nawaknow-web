import type { Metadata } from "next";

import { ContactForm } from "@/components/contact/contact-form";
import { StaticPage } from "@/components/layout/static-page";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Contact & Work With Us | Nawaknow Media",
  description:
    "Connect with Nawaknow Media (PT. Danawa Dalu Kreasi) for media partnerships, press releases, festival coverage, and brand collaborations.",
};

const contactLinks = [
  {
    label: "Company",
    href: undefined,
    value: "PT. Danawa Dalu Kreasi",
  },
  {
    label: "Press Release & Partnership Email",
    href: "mailto:nawaknow.id@gmail.com",
    value: "nawaknow.id@gmail.com",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/nawaknow/",
    value: "@nawaknow",
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@nawaknow",
    value: "@nawaknow",
  },
];

export default function ContactPage() {
  return (
    <StaticPage
      title="Contact & Work With Us"
      description="Media partnerships, press releases, live coverage, and brand collaborations."
    >
      <p className="text-foreground">
        Whether you are a festival promoter, record label, independent musician, or
        brand looking to collaborate with Nawaknow, reach out through our official
        channels below.
      </p>

      <ul className="space-y-4 rounded-xl border bg-card p-6">
        {contactLinks.map((item) => (
          <li key={item.label}>
            <p className="text-sm font-medium text-foreground">{item.label}</p>
            {item.href ? (
              <a
                href={item.href}
                target={item.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={item.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                className="text-sm text-muted-foreground transition-colors hover:text-primary"
              >
                {item.value}
              </a>
            ) : (
              <p className="text-sm text-muted-foreground">{item.value}</p>
            )}
          </li>
        ))}
      </ul>

      <Separator />

      <div className="space-y-4">
        <h2 className="font-heading text-xl font-semibold text-foreground">
          Send a message or press release inquiry
        </h2>
        <p className="text-sm text-muted-foreground">
          For music release submissions, please include links to your audio, press
          kit, and artist photos, or send directly to{" "}
          <a
            href="mailto:nawaknow.id@gmail.com"
            className="text-primary underline-offset-4 hover:underline"
          >
            nawaknow.id@gmail.com
          </a>
          .
        </p>
        <ContactForm />
      </div>
    </StaticPage>
  );
}
