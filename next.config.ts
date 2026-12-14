import type { NextConfig } from "next";

// Registry JSON is rebuilt on every deploy. Let browsers and the CDN keep it
// for an hour and serve the old copy for a day while they fetch the new one.
const registryCache = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
