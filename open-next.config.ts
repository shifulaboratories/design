import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Every page is prerendered at build time (no ISR), so prerendered HTML is
// served straight from Workers static assets. No R2 or KV cache needed.
const defaults = defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});

// Files from recent versions stay online, so pages opened before an update keep working.
const config = {
  ...defaults,
  buildCommand: "npm run build && npm run keep-old-files",
};

export default config;
