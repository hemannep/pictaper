import type { MetadataRoute } from "next";
import { guides } from "@/lib/content";
import { availableTools } from "@/lib/registry";
import { indexableSite, publicOrigin } from "@/lib/seo/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = publicOrigin;
  if (!indexableSite || !origin) return [];
  return ["/", "/tools", "/guides", "/about", "/accessibility",
    ...guides.map(({ slug }) => `/guides/${slug}`),
    ...availableTools.filter(({ indexable }) => indexable).map(({ slug }) => `/${slug}`),
  ].map((path) => ({ url: new URL(path, origin).href }));
}
