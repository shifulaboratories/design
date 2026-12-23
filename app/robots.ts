import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { isPrivate } from "@/lib/settings";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  if (isPrivate) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    // Embeds are bare previews for iframes; the API and the personal kit page have nothing to index.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/embed/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
