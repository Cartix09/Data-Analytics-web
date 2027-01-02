import Link from "@/components/ui/DynamicLink";
import { NotebookPen, PlayCircle } from "lucide-react";
import { ContactLink } from "@/components/forms/FormStatus";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { fmt } from "@/lib/locale";
import { authConfigured, currentUser, signInAvailable } from "@/lib/server/auth";
import { lessonHref, portalCourses, recentLesson, resumeFor } from "@/lib/server/learning";
import { quizSummaries, studentNoteCount, studyActivity } from "@/lib/server/learning-stats";
import { longDate, percent, shortDate, studyTime } from "@/lib/learn-format";
import { clock } from "@/lib/notes";
import { LearnHeader } from "@/components/learn/LearnHeader";
import { AuthScreen } from "@/components/learn/AuthScreen";
import { SignInForm } from "@/components/learn/SignInForm";
import { CourseCard, CourseImage } from "@/components/learn/CourseCard";
import { CourseStrip, stripModules } from "@/components/learn/CourseStrip";
import { ActivityChart } from "@/components/learn/ActivityChart";
import { Button } from "@/components/ui/Button";
import { WhatsAppButton } from "@/components/contact/WhatsAppButton";

export const generateMetadata = () => pageMetadata("learn", "/learn", { noindex: true });

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const locale = await getLocale();
  const [{ error }, dict, site, user] = await Promise.all([searchParams, getPageDict(locale), getSiteConfig(), currentUser()]);
  const t = dict.learn;
  const a = t.app;
  const available = signInAvailable();

  /* -------- Signed out -------- */
  if (!user) {
    const linkError = error === "expired" || error === "invalid" || error === "used" || error === "suspended" ? t.errors[error] : null;
    return (
      <>
        <LearnHeader locale={locale} dict={dict} />
        <AuthScreen title={available ? t.signIn.title : t.signIn.notConfiguredTitle} subtitle={available ? t.signIn.subtitle : t.signIn.notConfiguredBody}>
          {!available ? (
            <Button href="/login" size="lg" arrow>
              {t.signIn.hubCta}
            </Button>
          ) : (
            <div className="rounded-xl border border-line bg-white p-6 sm:p-8">
              {linkError ? (
                <p role="alert" className="mb-6 rounded-md border border-warning/30 bg-warning/10 px-3.5 py-3 text-[14px] text-[#7a5410]">
                  {linkError}
                </p>
              ) : null}
              <SignInForm t={t.signIn} errors={t.errors} />
              {/* Only when no email service is set up: the link is then printed instead of sent. */ process.env.NODE_ENV === "development" && !authConfigured() ? <p className="mt-6 rounded-md bg-paper-2 px-3.5 py-3 text-[13px] text-fg-muted">{t.signIn.devNote}</p> : null}
            </div>
          )}
          <p className="mt-6 text-[14px] leading-relaxed text-fg-muted">
            {t.signIn.help} <ContactLink contact={site.contact} t={dict.forms.direct} className="font-medium text-accent-ink underline-offset-4 hover:underline" />
          </p>
          <WhatsAppButton config={site.whatsapp} context="general" locale={locale} variant="link" size="md" className="mt-3">
            {dict.whatsapp.contact}
          </WhatsAppButton>
        </AuthScreen>
      </>
    );
  }

  /* -------- Signed in -------- */
  const courses = await portalCourses(user, locale);
  const recent = recentLesson(courses);
  const resumes = courses.map((c) => resumeFor(c));
  const [days, quizzes, noteCount] = await Promise.all([
    studyActivity(user.id, 28),
    quizSummaries(user.id, courses),
    studentNoteCount(user.id, courses),
  ]);
  const staff = courses.some((c) => c.staff);
  const week = days.slice(-7);
  const weekMinutes = week.reduce((s, d) => s + d.seconds, 0) / 60;
  const activeDays = week.filter((d) => d.seconds > 0 || d.completed > 0).length;
  const weekDone = week.reduce((s, d) => s + d.completed, 0);
  const hasActivity = days.some((d) => d.seconds > 0 || d.completed > 0);
  const firstName = user.name.trim().split(/\s+/)[0];

  return (
    <>
      <LearnHeader locale={locale} dict={dict} user={user} current="courses" />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[90rem] px-4 pb-20 pt-8 outline-none sm:px-6 sm:pt-10">
        <h1 className="text-display-sm">{firstName ? fmt(a.dashboard.greeting, { name: firstName }) : t.dashboard.welcome}</h1>
        {staff ? <p className="mt-3 max-w-2xl rounded-md border border-accent-ink/25 bg-accent-wash px-4 py-3 text-[14px] text-accent-ink">{t.dashboard.staffNote}</p> : null}

        {courses.length === 0 ? (
          <div className="mt-8 max-w-xl rounded-xl border border-line bg-white p-8">
            <p className="text-title">{t.dashboard.noAccessTitle}</p>
            <p className="mt-2 text-[15.5px] leading-relaxed text-fg-muted">
              {t.dashboard.noAccessBody} <ContactLink contact={site.contact} t={dict.forms.direct} className="font-medium text-accent-ink underline-offset-4 hover:underline" />
            </p>
            <WhatsAppButton config={site.whatsapp} context="general" locale={locale} size="md" className="mt-6">
              {dict.whatsapp.contact}
            </WhatsAppButton>
          </div>
        ) : (
          <>
            {recent ? (
              <section aria-labelledby="continue" className="mt-8 overflow-hidden rounded-xl bg-ink text-fg-inverse">
                <div className="grid gap-0 md:grid-cols-[minmax(0,22rem)_1fr]">
                  <Link href={lessonHref(recent.course, recent.module, recent.lesson)} tabIndex={-1} aria-hidden className="relative block">
                    <CourseImage src={recent.course.imageUrl} title={recent.course.title} className="h-full md:aspect-auto md:min-h-[13rem]" />
                    <span className="absolute inset-0 grid place-items-center bg-ink/30">
                      <PlayCircle className="h-12 w-12 text-fg-inverse drop-shadow" strokeWidth={1.5} aria-hidden />
                    </span>
                  </Link>
                  <div className="flex flex-col p-6 sm:p-8">
                    <h2 id="continue" className="text-[14px] text-fg-inverse-muted">
                      {recent.upNext ? a.dashboard.upNext : a.dashboard.continueTitle}
                    </h2>
                    <p className="mt-2 text-title-lg">{recent.lesson.title}</p>
                    <p className="mt-1 text-[14.5px] text-fg-inverse-muted">{recent.module.title}</p>
                    <p className="text-[14.5px] text-fg-inverse-muted">{recent.course.title}</p>
                    {!recent.upNext && recent.lesson.position > 5 && recent.lesson.duration ? (
                      <div className="mt-4 max-w-md">
                        <div className="h-1 overflow-hidden rounded-full bg-white/15">
                          <div className="h-full bg-accent" style={{ width: `${percent(recent.lesson.position, recent.lesson.duration)}%` }} />
                        </div>
                        <p className="mt-1.5 text-[13px] tabular text-fg-inverse-muted">{fmt(a.dashboard.stoppedAt, { time: clock(recent.lesson.position) })}</p>
                      </div>
                    ) : null}
                    <div className="mt-auto flex flex-wrap items-center gap-5 pt-6">
                      <Link href={lessonHref(recent.course, recent.module, recent.lesson)} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-5 text-[15px] font-semibold text-ink transition-transform duration-150 active:scale-[0.97]">
                        <PlayCircle className="h-4 w-4" aria-hidden />
                        {recent.upNext || recent.lesson.position < 5 ? a.dashboard.start : a.dashboard.resume}
                      </Link>
                      <div className="min-w-[12rem] flex-1">
                        <CourseStrip modules={stripModules(recent.course.modules)} label={fmt(a.course.completedOf, { a: recent.course.completedCount, b: recent.course.lessonCount })} tone="dark" />
                        <p className="mt-1.5 text-[12.5px] tabular text-fg-inverse-muted">{fmt(a.course.completedOf, { a: recent.course.completedCount, b: recent.course.lessonCount })}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <section aria-labelledby="courses">
                <h2 id="courses" className="text-title">
                  {a.dashboard.yourCourses}
                </h2>
                <div className="mt-4 grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                  {courses.map((c, i) => {
                    const r = resumes[i];
                    const left = c.lessonCount - c.completedCount;
                    const done = c.lessonCount > 0 && left === 0;
                    const open = c.modules.filter((m) => m.unlocked).length;
                    const meta = [fmt(a.dashboard.modules, { a: open, b: c.modules.length })];
                    if (c.expiresOn) meta.push(fmt(a.dashboard.accessUntil, { date: longDate(c.expiresOn, locale) }));
                    return (
                      <CourseCard
                        key={c.id}
                        href={`/learn/${c.slug}`}
                        resumeHref={r ? lessonHref(c, r.module, r.lesson) : `/learn/${c.slug}`}
                        title={c.title}
                        summary={c.summary}
                        image={c.imageUrl}
                        strip={stripModules(c.modules)}
                        stripLabel={fmt(a.course.completedOf, { a: c.completedCount, b: c.lessonCount })}
                        progressText={done ? a.dashboard.courseDone : fmt(a.dashboard.percent, { n: percent(c.completedCount, c.lessonCount) })}
                        leftText={done ? "" : left === 1 ? a.dashboard.oneLessonLeft : fmt(a.dashboard.lessonsLeft, { n: left })}
                        meta={meta}
                        cta={done ? a.dashboard.review : c.completedCount === 0 && c.lastActive === null ? a.dashboard.start : t.dashboard.continue}
                        badge={c.staff && c.modules.some((m) => m.draft) ? a.course.draft : null}
                      />
                    );
                  })}
                </div>
              </section>

              <aside className="space-y-8">
                <section aria-labelledby="activity" className="rounded-xl border border-line bg-white p-5">
                  <h2 id="activity" className="text-title-sm">
                    {a.dashboard.activityTitle}
                  </h2>
                  <dl className="mt-4 grid grid-cols-3 gap-3">
                    {[
                      [a.dashboard.thisWeek, studyTime(weekMinutes, a.dashboard)],
                      [a.dashboard.activeDays, fmt(a.dashboard.activeDaysValue, { n: activeDays })],
                      [a.dashboard.completedWeek, String(weekDone)],
                    ].map(([k, v]) => (
                      <div key={k} className="flex flex-col justify-between">
                        <dt className="text-[12.5px] leading-tight text-fg-muted">{k}</dt>
                        <dd className="mt-1 text-[17px] font-semibold tabular">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-5">
                    {hasActivity ? (
                      <ActivityChart
                        label={a.dashboard.activityCaption}
                        caption={a.dashboard.activityCaption}
                        days={days.map((d) => ({ label: shortDate(d.day, locale), minutes: d.seconds / 60, text: `${shortDate(d.day, locale)}: ${studyTime(d.seconds / 60, a.dashboard)}` }))}
                      />
                    ) : (
                      <p className="text-[14px] text-fg-muted">{a.dashboard.activityEmpty}</p>
                    )}
                  </div>
                </section>

                <section aria-labelledby="quizzes" className="rounded-xl border border-line bg-white p-5">
                  <h2 id="quizzes" className="text-title-sm">
                    {a.dashboard.quizzesTitle}
                  </h2>
                  {quizzes.length ? (
                    <ul className="mt-3 divide-y divide-line">
                      {quizzes.map((q) => (
                        <li key={q.lessonId} className="py-3">
                          <Link href={q.href} className="text-[14.5px] font-medium underline-offset-4 hover:underline">
                            {q.title}
                          </Link>
                          <p className="mt-0.5 text-[13px] text-fg-muted">{q.course}</p>
                          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                            <span className={q.passed ? "font-medium text-[#1f6b43]" : "font-medium text-[#7a5410]"}>{q.passed ? a.dashboard.quizPassed : a.dashboard.quizNotPassed}</span>
                            <span className="tabular">{fmt(a.dashboard.quizBest, { a: q.best, b: q.total })}</span>
                            <span className="text-fg-subtle">{q.attempts === 1 ? a.dashboard.quizAttempt : fmt(a.dashboard.quizAttempts, { n: q.attempts })}</span>
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[14px] text-fg-muted">{a.dashboard.quizzesEmpty}</p>
                  )}
                </section>

                <Link href="/learn/notes" className="flex items-center gap-4 rounded-xl border border-line bg-white p-5 transition-colors hover:border-ink">
                  <NotebookPen className="h-6 w-6 shrink-0 text-accent-ink" aria-hidden />
                  <span>
                    <span className="block text-title-sm">{a.dashboard.notesTitle}</span>
                    <span className="block text-[13.5px] text-fg-muted">{noteCount ? (noteCount === 1 ? a.dashboard.notesOne : fmt(a.dashboard.notesCount, { n: noteCount })) : a.dashboard.notesEmpty}</span>
                  </span>
                </Link>

                <div className="text-[14px] text-fg-muted">
                  <p>{t.dashboard.questions}</p>
                  <WhatsAppButton config={site.whatsapp} context="general" locale={locale} variant="link" size="md" className="mt-1">
                    {dict.whatsapp.contact}
                  </WhatsAppButton>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>
    </>
  );
}
