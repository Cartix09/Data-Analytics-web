import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getPageDict } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { fmt } from "@/lib/locale";
import { requireStudent } from "@/lib/portal/guard";
import { studentCourses } from "@/lib/portal/data";
import { PortalHero } from "@/components/learn/PortalHero";
import { ProgressSummary } from "@/components/learn/Progress";
import { Section } from "@/components/ui/Section";
import { Chip } from "@/components/ui/Chip";

export const generateMetadata = () => pageMetadata("learn", "/learn", { noindex: true });

export default async function PortalCoursePage({ params }: { params: Promise<{ courseSlug: string }> }) {
  const email = await requireStudent();
  const { courseSlug } = await params;
  const locale = await getLocale();
  const [dict, courses] = await Promise.all([getPageDict(locale), studentCourses(email, locale)]);
  const course = courses.find((c) => c.slug === courseSlug);
  if (!course) notFound();
  const t = dict.learn;

  return (
    <>
      <PortalHero kicker={t.eyebrow} title={course.title} subtitle={course.summary} back={{ href: "/learn", label: t.course.backToPortal }} />
      <Section tone="paper" spacing="tight">
        <h2 className="mb-5 text-title">{t.course.modules}</h2>
        <ol className="grid gap-4 md:grid-cols-2">
          {course.modules.map((m, i) => {
            const ids = m.lessons.map((l) => `${course.slug}/${m.slug}/${l.slug}`);
            const body = (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="tabular font-mono text-[12.5px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                  {m.unlocked ? (
                    <span className="text-[13px] text-fg-muted">{fmt(t.module.lessons, { n: m.lessons.length })}</span>
                  ) : (
                    <Chip tone="muted">
                      <Lock className="h-3 w-3" aria-hidden /> {t.dashboard.locked}
                    </Chip>
                  )}
                </div>
                <h3 className="mt-4 text-title">{m.title}</h3>
                {m.summary ? <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{m.summary}</p> : null}
                {m.unlocked ? (
                  <ProgressSummary ids={ids} template={t.dashboard.progress} className="mt-6" />
                ) : (
                  <p className="mt-6 text-[13.5px] text-fg-subtle">{t.dashboard.notInEnrollment}</p>
                )}
              </>
            );
            return (
              <li key={m.slug}>
                {m.unlocked ? (
                  <Link href={`/learn/${course.slug}/${m.slug}`} className="lift block h-full rounded-xl border border-line bg-white p-6 hover:border-line-strong">
                    {body}
                  </Link>
                ) : (
                  <div className="h-full rounded-xl border border-dashed border-line-strong bg-paper p-6">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      </Section>
    </>
  );
}
