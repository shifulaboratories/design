import type { NextConfig } from "next";
import { settings } from "./company/settings";
import { getEntry } from "./registry/index";
import { movedTo, removed } from "./registry/moved";

// Registry JSON is rebuilt on every deploy. Let browsers and the CDN keep it
// for an hour and serve the old copy for a day while they fetch the new one.
const registryCache = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";

// Pages that were merged or removed in the Dec 2026 simplification. Permanent, so
// search engines move their ranking to the new page. Keep these: old links live on.
const moved: [string, string][] = [
  ["/templates", "/examples"],
  ["/templates/:slug", "/examples/:slug"],
  ["/recipes", "/examples"],
  ["/recipes/:slug", "/examples/:slug"],
  ["/showcase", "/examples"],
  ["/showcase/crm", "/examples/crm"],
  ["/showcase/ops-dashboard", "/examples/ops-dashboard"],
  ["/showcase/landing-page", "/examples/landing-page"],
  ["/showcase/:slug", "/examples"],
  ["/embed/recipe/:slug", "/examples/:slug"],
  ["/guides/build-a-site-with-your-agent", "/docs#agent"],
  ["/guides/make-your-own-theme", "/docs#new-theme"],
  ["/guides/:slug*", "/docs"],
  ["/resources", "/docs"],
  ["/playbooks/:slug*", "/"],
  ["/tools/:slug*", "/"],
  ["/themes", "/components"],
  ["/kit", "/components?category=saved"],
  ["/changelog/:slug*", settings.repoUrl ? `${settings.repoUrl}/commits/main` : "/"],
  ...Object.entries(movedTo).filter(([, to]) => getEntry(to)).flatMap(([from, to]): [string, string][] => [
    [`/components/${from}`, `/components/${to}`],
    [`/r/${from}.json`, `/r/${to}.json`],
  ]),
  [`/components/:name(${removed.join("|")})`, "/components"],
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return moved.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  async headers() {
    return [
      { source: "/r/:path*", headers: [{ key: "Cache-Control", value: registryCache }, { key: "Access-Control-Allow-Origin", value: "*" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
