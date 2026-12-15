import type { MetadataRoute } from "next";
import { SITE_URL, seoPages } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return seoPages().map((p) => ({
    url: p.path === "/" ? SITE_URL : `${SITE_URL}${p.path}`,
    ...(p.updated ? { lastModified: p.updated } : {}),
    priority: p.priority,
  }));
}
