import type { Metadata } from "next";
import { parseSiteOrigin } from "./config.mjs";

export const publicOrigin = parseSiteOrigin(process.env.SITE_URL);
export const indexableSite = process.env.SITE_ENV === "production" && !!publicOrigin;

export function pageMetadata(path: string, title: string, description: string, indexable = true): Metadata {
  const url = publicOrigin ? new URL(path, publicOrigin).href : undefined;
  return {
    title,
    description,
    alternates: url ? { canonical: url } : undefined,
    robots: indexable && indexableSite ? { index: true, follow: true } : { index: false, follow: indexableSite },
    openGraph: {
      title, description, url, siteName: "PicTaper", locale: "en_US", type: "website",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "PicTaper — Free Online Image Tools" }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
  };
}

export const home = {
  title: "PicTaper – Free Image Compressor, Resizer & Converter",
  description: "Compress, resize and convert images online with PicTaper. Free, browser-based image tools with no account required.",
};

export function breadcrumbs(items: { name: string; href: string }[]) {
  if (!publicOrigin) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", href: "/" }, ...items].map(({ name, href }, index) => ({
      "@type": "ListItem", position: index + 1, name, item: new URL(href, publicOrigin).href,
    })),
  };
}
