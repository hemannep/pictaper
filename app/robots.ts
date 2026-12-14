import type { MetadataRoute } from "next";
import { indexableSite, publicOrigin } from "@/lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: indexableSite && publicOrigin ? new URL("/sitemap.xml", publicOrigin).href : undefined,
  };
}
