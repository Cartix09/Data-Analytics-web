import Link from "@/components/ui/DynamicLink";
import { notFound } from "next/navigation";
import { ArrowLeft, PlayCircle } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { fmt } from "@/lib/locale";
import { waHref } from "@/lib/whatsapp";
import { requirePortalUser } from "@/lib/server/portal-guard";
import { lessonHref, portalCourse, resumeFor } from "@/lib/server/learning";
import { longDate, money, percent } from "@/lib/learn-format";
import { clock } from "@/lib/notes";
import { LearnHeader } from "@/components/learn/LearnHeader";
import { CourseImage } from "@/components/learn/CourseCard";
import { CourseStrip, stripModules } from "@/components/learn/CourseStrip";
import { Curriculum } from "@/components/learn/Curriculum";
import { WhatsAppButton } from "@/components/contact/WhatsAppButton";

export const generateMetadata = () => pageMetadata("learn", "/learn", { noindex: true });

export default async function PortalCoursePage({ params }: { params: Promise<{ courseSlug: string }> }) {
  const user = await requirePortalUser();
  const { courseSlug } = await params;
  const locale = await getLocale();
  const [dict, site, course] = await Promise.all([getPageDict(locale), getSiteConfig(), portalCourse(user, courseSlug, locale)]);
  // No enrollment and no staff access: the course does not exist for this person.
  if (!course) notFound();
  const t = dict.learn;
  const a = t.app;
  const resume = resumeFor(course);
  const left = course.lessonCount - course.completedCount;
  const done = course.lessonCount > 0 && left === 0;
  const started = course.lastActive !== null;
  const lessonsTotal = course.modules.reduce((s, m) => s + m.lessons.length, 0);
  // Long courses open on the module to continue; short ones show everything.
  const openModules = new Set(lessonsTotal <= 40 ? course.modules.map((m) => m.id) : resume ? [resume.module.id] : course.modules.slice(0, 1).map((m) => m.id));
  const ask = site.whatsapp ? waHref(site.whatsapp, "course", locale, { course: course.title }) : null;
  const locked = course.modules.filter((m) => m.state === "locked");

  return (
    <>
      <LearnHeader locale={locale} dict={dict} user={user} current="courses" />
      <main id="main" tabIndex={-1} className="outline-none">
        <section className="bg-ink text-fg-inverse">
          <div className="mx-auto grid max-w-[90rem] gap-8 px-4 pb-10 pt-6 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] md:items-center md:pb-12 md:pt-8">
            <div className="min-w-0">
              <Link href="/learn" className="inline-flex items-center gap-1.5 text-[14px] text-fg-inverse-muted hover:text-fg-inverse">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                {a.nav.courses}
              </Link>
              <h1 className="mt-4 text-display-sm">{course.title}</h1>
              {course.summary ? <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-fg-inverse-muted">{course.summary}</p> : null}
              <div className="mt-7 max-w-2xl">
                <CourseStrip modules={stripModules(course.modules)} label={fmt(a.course.completedOf, { a: course.completedCount, b: course.lessonCount })} size="lg" tone="dark" />
                <p className="mt-2.5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-[14px] tabular">
                  <span>{fmt(a.course.completedOf, { a: course.completedCount, b: course.lessonCount })}</span>
                  <span className="text-fg-inverse-muted">{done ? a.dashboard.courseDone : fmt(a.dashboard.percent, { n: percent(course.completedCount, course.lessonCount) })}</span>
                </p>
              </div>
              {resume ? (
                <Link
                  href={lessonHref(course, resume.module, resume.lesson)}
                  className="mt-7 inline-flex min-h-12 items-center gap-2.5 rounded-md bg-accent px-6 text-[15.5px] font-semibold text-ink transition-transform duration-150 active:scale-[0.97]"
                >
                  <PlayCircle className="h-5 w-5" aria-hidden />
                  {done ? a.course.review : started ? a.course.continue : a.course.start}
                </Link>
              ) : null}
            </div>
            <CourseImage src={course.imageUrl} title={course.title} className="hidden rounded-lg md:block" sizes="24rem" />
          </div>
        </section>

        <div className="mx-auto grid max-w-[90rem] gap-10 px-4 pb-20 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-labelledby="content">
            <h2 id="content" className="mb-4 text-title">
              {a.course.content}
            </h2>
            <Curriculum course={course} dict={dict} locale={locale} variant="page" openModules={openModules} askHref={ask} />
          </section>
          <aside className="space-y-6 lg:pt-11">
            <section aria-labelledby="progress" className="rounded-xl border border-line bg-white p-5">
              <h2 id="progress" className="text-title-sm">
                {a.course.progress}
              </h2>
              <p className="mt-3 text-[32px] font-semibold leading-none tabular">{percent(course.completedCount, course.lessonCount)}%</p>
              <dl className="mt-4 space-y-2 text-[14px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-fg-muted">{t.lesson.completed}</dt>
                  <dd className="tabular font-medium">{course.completedCount}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-fg-muted">{a.course.remainingLabel}</dt>
                  <dd className="tabular font-medium">{left}</dd>
                </div>
                {course.expiresOn ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-fg-muted">{t.dashboard.accessUntil}</dt>
                    <dd className="font-medium">{longDate(course.expiresOn, locale)}</dd>
                  </div>
                ) : null}
              </dl>
              {resume && started && !resume.upNext && resume.lesson.position > 5 ? (
                <p className="mt-4 border-t border-line pt-4 text-[13.5px] text-fg-muted">
                  <Link href={lessonHref(course, resume.module, resume.lesson)} className="font-medium text-fg underline-offset-4 hover:underline">
                    {resume.lesson.title}
                  </Link>
                  <span className="mt-0.5 block tabular">{fmt(a.dashboard.stoppedAt, { time: clock(resume.lesson.position) })}</span>
                </p>
              ) : null}
            </section>
            {locked.length && !course.staff ? (
              <section className="rounded-xl border border-line bg-white p-5 text-[14px]">
                <p className="font-medium">{t.dashboard.notInEnrollment}</p>
                <ul className="mt-2 space-y-1.5 text-fg-muted">
                  {locked.map((m) => (
                    <li key={m.id} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">{m.title}</span>
                      {m.priceMinor ? <span className="shrink-0 tabular">{money(m.priceMinor, course.currency)}</span> : null}
                    </li>
                  ))}
                </ul>
                {course.priceMinor ? <p className="mt-3 border-t border-line pt-3 font-medium tabular">{fmt(a.course.fullPrice, { price: money(course.priceMinor, course.currency) })}</p> : null}
                <WhatsAppButton config={site.whatsapp} context="course" course={course.title} locale={locale} size="md" className="mt-4 w-full">
                  {t.dashboard.requestAccess}
                </WhatsAppButton>
              </section>
            ) : null}
          </aside>
        </div>
      </main>
    </>
  );
}
