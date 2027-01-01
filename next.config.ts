import path from "node:path";
import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // Script sources are not restricted here (that needs per-request nonces);
  // this blocks framing, plugin content and form/base hijacking.
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Images are served from R2 (/media/*) or /public at their uploaded size: no
  // runtime optimizer on Workers, which also removes the Image API attack surface.
  images: { unoptimized: true },
  webpack(config) {
    // Backport of a React hydration fix (see scripts/react-hydration-replay-fix.cjs).
    config.module.rules.push({
      test: /[\\/]next[\\/]dist[\\/]compiled[\\/]react-dom[\\/]cjs[\\/]react-dom-client\.(production|development)\.js$/,
      loader: path.join(process.cwd(), "scripts/react-hydration-replay-fix.cjs"),
    });
    return config;
  },
  async redirects() {
    // Corporate training moved from the course catalogue to its own B2B page.
    return [
      { source: "/courses/corporate-analytics-training", destination: "/corporate-training", permanent: true },
      // The Sanity Studio was replaced by the admin panel.
      { source: "/studio", destination: "/admin/login", permanent: false },
      { source: "/studio/:path*", destination: "/admin/login", permanent: false },
      // Social preview images became static files (scripts/og): links shared before keep working.
      { source: "/opengraph-image", destination: "/og/default.png", permanent: true },
      { source: "/twitter-image", destination: "/og/default.png", permanent: true },
      { source: "/bootcamp/opengraph-image", destination: "/og/bootcamp.png", permanent: true },
      { source: "/bootcamp/twitter-image", destination: "/og/bootcamp.png", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Font file names carry a content hash (lib/fonts.ts), so they never change in place.
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      {
        source: "/learn/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      { source: "/learn", headers: [{ key: "Cache-Control", value: "private, no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // Private areas: never stored by shared caches, never indexed.
      ...["/admin", "/admin/:path*", "/api/admin/:path*", "/api/learn/:path*"].map((source) => ({
        source,
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      })),
    ];
  },
};

export default nextConfig;

// Local Cloudflare bindings (D1, R2 in .wrangler/state) for `next dev`, read from wrangler.jsonc.
if (process.env.NODE_ENV === "development") initOpenNextCloudflareForDev();
