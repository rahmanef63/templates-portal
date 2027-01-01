import type { Metadata } from "next";
import { SITE_URL } from "../site";

const TITLE = "Brand Kit — Portable brand settings & JSON export";
const DESCRIPTION =
  "Build and download a portable brand-kit.json in your browser: colors, theme preset, logo, favicon, contact details, and social links. Nothing is uploaded.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/brand-kit` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/brand-kit" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Brand Kit", item: `${SITE_URL}/brand-kit` },
      ],
    },
    {
      "@type": "WebApplication",
      name: "Brand Kit",
      description: DESCRIPTION,
      url: `${SITE_URL}/brand-kit`,
      applicationCategory: "DesignApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true,
      featureList: [
        "Export brand-kit.json",
        "Maps to siteSettings",
        "Runs entirely in the browser",
      ],
    },
  ],
};

export default function BrandKitLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c"),
        }}
      />
      {children}
    </>
  );
}
