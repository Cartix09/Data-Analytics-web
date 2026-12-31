import Link from "next/link";
import { contactHref } from "@/components/forms/FormStatus";
import { notFound } from "next/navigation";
import { CircleCheck, Lock } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { requirePortalUser } from "@/lib/server/portal-guard";
import { portalCourse } from "@/lib/server/learning";
import { PortalHero } from "@/components/learn/PortalHero";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";

export const generateMetadata = () => pageMetadata("learn", "/learn", { noindex: true });

export default async function PortalModulePage({ params }: { params: Promise<{ courseSlug: string; moduleSlug: string }> }) {
  const user = await requirePortalUser();
  const { courseSlug, moduleSlug } = await params;
  const locale = await getLocale();
  const [dict, site, course] = await Promise.all([getPageDict(locale), getSiteConfig(), portalCourse(user, courseSlug, locale)]);
  const mod = course?.modules.find((m) => m.slug === moduleSlug);
  if (!course || !mod) notFound();
  const t = dict.learn;

  // Locked: only the module title is shown. Its lessons are never loaded.
  if (!mod.unlocked) {
    return (
      <>
        <PortalHero kicker={course.title} title={mod.title} back={{ href: `/learn/${course.slug}`, label: t.module.backToCourse }} />
        <Section tone="paper" spacing="tight">
          <div className="max-w-xl rounded-xl border border-line bg-white p-8">
            <Lock className="h-5 w-5 text-fg-muted" aria-hidden />
            <p className="mt-4 text-title">{t.denied.title}</p>
            <p className="mt-2 text-[15.5px] leading-relaxed text-fg-muted">{t.denied.body}</p>
            <Button href={contactHref(site.contact)} variant="secondary" className="mt-6">
              {t.dashboard.requestAccess}
            </Button>
          </div>
        </Section>
      </>
    );
  }

  return (
    <>
      <PortalHero kicker={course.title} title={mod.title} subtitle={mod.summary} back={{ href: `/learn/${course.slug}`, label: t.module.backToCourse }} />
      <Section tone="paper" spacing="tight">
        {mod.lessons.length === 0 ? (
          <p className="max-w-xl rounded-xl border border-dashed border-line-strong bg-white p-6 text-[15px] text-fg-muted">{t.module.empty}</p>
        ) : (
          <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {mod.lessons.map((l, i) => (
              <li key={l.slug}>
                <Link href={`/learn/${course.slug}/${mod.slug}/${l.slug}`} className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-5 py-4 transition-colors hover:bg-paper sm:px-6">
                  <span className="tabular font-mono text-[12.5px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <span className="block text-[15.5px] font-medium">
                      {l.title}
                      {l.draft ? <span className="ml-2 rounded bg-warning/15 px-1.5 py-0.5 text-[11px] font-medium text-[#7a5410]">Draft</span> : null}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-fg-muted">
                      {t.lesson.types[l.type]}
                      {l.minutes ? ` · ${l.minutes} ${dict.common.minutes}` : ""}
                    </span>
                  </span>
                  {l.completed ? (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1f6b43]">
                      <CircleCheck className="h-4 w-4" aria-hidden />
                      <span className="sr-only sm:not-sr-only">{t.lesson.completed}</span>
                    </span>
                  ) : (
                    <span />
                  )}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </>
  );
}
