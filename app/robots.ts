import type { MetadataRoute } from "next";
import { PRODUCTION_URL, site } from "@/content/site";

// Read per request, so the Worker's SITE_URL applies (preview deployments are never indexed).
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  if (site.url !== PRODUCTION_URL) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/login", "/admin", "/studio", "/learn"] }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
