import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * Every page renders per request (language cookie, signed-in users), and
 * website content comes from D1 with its own version check (lib/cms/store.ts),
 * so Next.js revalidation is not used. The read-only static-assets cache
 * serves the few prerendered files (robots.txt, social image) from Workers
 * Static Assets: no KV or R2 cache bucket is needed.
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
