import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { getAllCourseSlugs } from "@/lib/content";

// Built per request from the published courses, so a newly published course is listed at once.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getAllCourseSlugs();
  const routes = ["/", "/courses", ...slugs.map((s) => `/courses/${s}`), "/consulting", "/corporate-training", "/about", "/resources", "/contact", "/legal/privacy", "/legal/terms"];
  return routes.map((path) => ({
    url: `${site.url}${path === "/" ? "" : path}`,
    changeFrequency: "weekly" as const,
    priority: path === "/" ? 1 : path === "/consulting" ? 0.9 : path.startsWith("/courses/") ? 0.8 : 0.7,
  }));
}
