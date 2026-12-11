import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/login", "/admin", "/studio", "/learn"] }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
