import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    // Embeds are bare previews for iframes; the API and the personal kit page have nothing to index.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/embed/", "/kit"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
