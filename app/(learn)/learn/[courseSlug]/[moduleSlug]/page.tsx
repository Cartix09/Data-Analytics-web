import { notFound, redirect } from "next/navigation";
import { getLocale } from "@/lib/i18n";
import { requirePortalUser } from "@/lib/server/portal-guard";
import { portalCourse } from "@/lib/server/learning";

/** Modules are shown on the course page; older links to a module open it there. */
export default async function PortalModulePage({ params }: { params: Promise<{ courseSlug: string; moduleSlug: string }> }) {
  const user = await requirePortalUser();
  const { courseSlug, moduleSlug } = await params;
  const course = await portalCourse(user, courseSlug, await getLocale());
  const mod = course?.modules.find((m) => m.slug === moduleSlug);
  if (!course || !mod) notFound();
  redirect(`/learn/${course.slug}#module-${mod.slug}`);
}
