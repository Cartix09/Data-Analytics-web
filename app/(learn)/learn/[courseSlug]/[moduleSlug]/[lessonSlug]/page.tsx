import Link from "@/components/ui/DynamicLink";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Download, ExternalLink, FileCheck2, Lock } from "lucide-react";
import { ContactLink } from "@/components/forms/FormStatus";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { fmt } from "@/lib/locale";
import { waHref } from "@/lib/whatsapp";
import { requirePortalUser } from "@/lib/server/portal-guard";
import { lessonView, type LessonResource } from "@/lib/server/learning";
import { drivePreviewUrl, driveViewUrl, youTubeEmbedUrl, youTubeWatchUrl } from "@/lib/video";
import { longDate, percent } from "@/lib/learn-format";
import { EmbedPlayer } from "@/components/learn/EmbedPlayer";
import { GoogleAccountForm } from "@/components/learn/GoogleAccountForm";
import { WhatsAppButton } from "@/components/contact/WhatsAppButton";
import { MarkComplete } from "@/components/learn/Progress";
import { Markdown } from "@/components/learn/Markdown";
import { LearnHeader } from "@/components/learn/LearnHeader";
import { CourseStrip, stripModules } from "@/components/learn/CourseStrip";
import { Curriculum, LESSON_ICON } from "@/components/learn/Curriculum";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { LessonTabs, type LessonTab } from "@/components/learn/player/LessonTabs";
import { PlayerLayout } from "@/components/learn/player/PlayerLayout";
import { NotesPanel } from "@/components/learn/NotesPanel";
import { Quiz } from "@/components/learn/Quiz";
import { RevealSolution } from "@/components/learn/Exercise";
import { Button } from "@/components/ui/Button";

export const generateMetadata = () => pageMetadata("learn", "/learn", { noindex: true });

const sizeLabel = (n: number | null) => (!n ? "" : n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const extension = (name: string | null) => (name?.split(".").pop() ?? "").toUpperCase();

export default async function LessonPage({ params }: { params: Promise<{ courseSlug: string; moduleSlug: string; lessonSlug: string }> }) {
  const user = await requirePortalUser();
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const locale = await getLocale();
  const [dict, site, view] = await Promise.all([getPageDict(locale), getSiteConfig(), lessonView(user, courseSlug, moduleSlug, lessonSlug, locale)]);
  if (!view) notFound();
  const t = dict.learn;
  const a = t.app;
  const header = (course: typeof view.course) => (
    <LearnHeader locale={locale} dict={dict} user={user} current="courses">
      <div className="hidden min-w-0 items-center gap-4 md:flex">
        <Link href={`/learn/${course.slug}`} className="min-w-0 truncate text-[14px] font-medium text-fg-inverse underline-offset-4 hover:underline">
          {course.title}
        </Link>
        <div className="hidden w-40 shrink-0 xl:block">
          <CourseStrip modules={stripModules(course.modules)} label={fmt(a.course.completedOf, { a: course.completedCount, b: course.lessonCount })} size="sm" tone="dark" />
        </div>
        <span className="hidden shrink-0 text-[13px] tabular text-fg-inverse-muted xl:inline">{fmt(a.dashboard.percent, { n: percent(course.completedCount, course.lessonCount) })}</span>
      </div>
    </LearnHeader>
  );

  /* -------- Locked or scheduled: nothing of the lesson is rendered -------- */
  if ("locked" in view) {
    const { course, module: mod } = view;
    const scheduled = mod.state === "scheduled" && mod.releaseOn;
    return (
      <>
        {header(course)}
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[40rem] px-4 pb-20 pt-14 outline-none">
          <Lock className="h-8 w-8 text-fg-subtle" aria-hidden />
          <h1 className="mt-4 text-display-sm">{scheduled ? fmt(a.locked.scheduledTitle, { date: longDate(mod.releaseOn!, locale) }) : a.locked.title}</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-fg-muted">{scheduled ? a.locked.scheduledBody : fmt(a.locked.body, { module: mod.title })}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button href={`/learn/${course.slug}`} variant="secondary">
              {a.locked.back}
            </Button>
            {!scheduled ? (
              <WhatsAppButton config={site.whatsapp} context="course" course={course.title} locale={locale} size="md">
                {t.dashboard.requestAccess}
              </WhatsAppButton>
            ) : null}
          </div>
        </main>
      </>
    );
  }

  const { course, module: mod, lesson, resources, prev, next, activity } = view;
  const v = lesson.video;
  const pl = t.lesson.player;
  const Icon = LESSON_ICON[lesson.type];
  const flat = course.modules.flatMap((m) => m.lessons.filter((l) => l.open));
  const index = flat.findIndex((l) => l.id === lesson.id);
  const fileVideo = v.kind === "file";
  const materials = resources.filter((r) => !r.solution);
  const solutionFiles = resources.filter((r) => r.solution);
  const ask = site.whatsapp ? waHref(site.whatsapp, "course", locale, { course: course.title }) : null;
  const curriculum = (variant: "page" | "sidebar") => <Curriculum course={course} dict={dict} locale={locale} variant={variant} currentLessonId={lesson.id} openModules={new Set([mod.id])} askHref={ask} />;

  /* -------- The stage: the video above the lesson -------- */
  const embed = (src: string) => (
    <div className="mx-auto max-w-[70rem]">
      <EmbedPlayer src={src} title={lesson.title} playLabel={pl.play} note={pl.loadNote} />
    </div>
  );
  const stage = fileVideo ? (
    <LessonPlayer
      lessonId={lesson.id}
      src={`/api/learn/video/${encodeURIComponent(lesson.id)}`}
      title={lesson.title}
      start={lesson.positionSeconds}
      completed={lesson.completed}
      captions={lesson.captions.map((c) => ({ ...c, label: a.player.languages[c.lang] }))}
      preferredCaption={locale !== "en" && lesson.captions.some((c) => c.lang === locale) ? locale : null}
      next={next ? { href: next.href, title: next.title } : null}
      t={{ ...a.player, retry: a.quiz.retry }}
    />
  ) : v.kind === "gdrive" ? (
    embed(drivePreviewUrl(v.fileId))
  ) : v.kind === "youtube" ? (
    embed(youTubeEmbedUrl(v.id))
  ) : v.kind === "external" && v.embed ? (
    embed(v.embed)
  ) : null;

  /* -------- Overview: description, the written lesson, quiz or exercise -------- */
  const overview = (
    <div className="space-y-8">
      {v.kind === "gdrive" ? (
        <div className="space-y-3">
          {v.shareState === "pending" ? (
            <div role="status" className="rounded-lg border border-accent-ink/25 bg-accent-wash px-4 py-3 text-[14px]">
              <p className="font-medium text-accent-ink">{pl.pendingTitle}</p>
              <p className="mt-1 text-fg-muted">{fmt(pl.pendingBody, { email: v.googleEmail ?? "" })}</p>
            </div>
          ) : null}
          <a href={driveViewUrl(v.fileId)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-accent-ink underline-offset-4 hover:underline">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden /> {pl.openDrive}
          </a>
          <details className="rounded-lg border border-line bg-white">
            <summary className="flex min-h-11 cursor-pointer items-center px-4 text-[14px] font-medium">{pl.helpTitle}</summary>
            <ul className="list-disc space-y-1.5 border-t border-line px-4 py-3 pl-8 text-[14px] leading-relaxed text-fg-muted">
              {v.googleEmail ? <li>{fmt(pl.helpSignIn, { email: v.googleEmail })}</li> : null}
              {v.googleEmail ? <li>{fmt(pl.helpSwitch, { email: v.googleEmail })}</li> : null}
              <li>{pl.helpCookies}</li>
              <li>{pl.helpProcessing}</li>
              <li>{pl.helpLimit}</li>
            </ul>
            {v.googleEmail ? (
              <div className="border-t border-line px-4 py-4">
                <GoogleAccountForm t={pl} current={v.googleEmail} requested={v.requested} />
              </div>
            ) : null}
          </details>
        </div>
      ) : null}
      {v.kind === "youtube" ? (
        <a href={youTubeWatchUrl(v.id)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-accent-ink underline-offset-4 hover:underline">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden /> {pl.openYouTube}
        </a>
      ) : null}
      {(v.kind === "external" && !v.embed) || (lesson.type === "external" && lesson.videoUrl) ? (
        <div className="rounded-xl border border-line bg-white p-6">
          <p className="text-[15px] text-fg-muted">{lesson.type === "external" ? lesson.summary || t.lesson.externalVideo : t.lesson.externalVideo}</p>
          <Button href={v.kind === "external" ? v.url : lesson.videoUrl!} className="mt-4" arrow="external">
            {lesson.type === "external" ? t.lesson.openLink : t.lesson.openVideo}
          </Button>
        </div>
      ) : null}
      {lesson.type === "video" && v.kind === "none" ? <div className="rounded-xl border border-dashed border-line-strong bg-white p-6 text-[15px] text-fg-muted">{t.lesson.noVideo}</div> : null}

      {lesson.summary && lesson.type !== "external" ? <p className="max-w-prose text-[16.5px] leading-relaxed text-fg-muted">{lesson.summary}</p> : null}
      {lesson.body ? <Markdown source={lesson.body} /> : null}

      {activity.quiz ? (
        <section aria-labelledby="quiz">
          <h2 id="quiz" className="text-title">
            {a.quiz.title}
          </h2>
          <div className="mt-3">
            <Quiz
              lessonId={lesson.id}
              quiz={activity.quiz.quiz}
              last={activity.quiz.last}
              attempts={activity.quiz.attempts.map((x) => ({ ...x, label: longDate(x.at, locale) }))}
              t={{ ...a.quiz, passedShort: a.dashboard.quizPassed, notPassedShort: a.dashboard.quizNotPassed }}
            />
          </div>
        </section>
      ) : null}

      {activity.exercise ? (
        <section aria-labelledby="exercise" className="rounded-xl border border-line bg-white p-5 sm:p-6">
          <h2 id="exercise" className="flex items-center gap-2 text-title-sm">
            <FileCheck2 className="h-5 w-5 text-accent-ink" aria-hidden />
            {a.exercise.solution}
          </h2>
          {activity.exercise.revealed ? (
            <div className="mt-4 space-y-5">
              {activity.exercise.solution ? <Markdown source={activity.exercise.solution} /> : null}
              {solutionFiles.length ? <Files items={solutionFiles} t={t} /> : null}
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              <p className="text-[14.5px] leading-relaxed text-fg-muted">{a.exercise.revealNote}</p>
              <RevealSolution lessonId={lesson.id} label={a.exercise.reveal} pendingLabel={a.exercise.revealing} errorLabel={t.lesson.saveError} />
            </div>
          )}
        </section>
      ) : null}

      {(lesson.type === "download" || lesson.type === "exercise") && materials.length ? (
        <section aria-label={lesson.type === "exercise" ? a.exercise.files : t.lesson.materials}>
          {lesson.type === "exercise" ? <h2 className="mb-3 text-title-sm">{a.exercise.files}</h2> : null}
          <Files items={materials} t={t} />
        </section>
      ) : null}
    </div>
  );

  // On small screens the course content is a tab, second so it is always in view.
  const tabs: LessonTab[] = [
    { id: "overview", label: a.player.overview, content: overview },
    { id: "content", label: a.player.content, content: <div className="-mx-4 border-y border-line bg-white sm:mx-0 sm:rounded-xl sm:border">{curriculum("sidebar")}</div>, compactOnly: true },
    { id: "notes", label: a.player.notes, content: <NotesPanel lessonId={lesson.id} initial={lesson.note} video={fileVideo} t={a.notes} /> },
  ];
  if (materials.length && lesson.type !== "download" && lesson.type !== "exercise") tabs.push({ id: "materials", label: `${a.player.materials} (${materials.length})`, content: <Files items={materials} t={t} /> });

  return (
    <>
      {header(course)}
      <PlayerLayout sidebar={curriculum("sidebar")} title={a.player.content} labels={{ hide: a.player.hideContent, show: a.player.showContent }}>
        <main id="main" tabIndex={-1} className="outline-none">
          {stage ? <div className="bg-black">{stage}</div> : null}
          <div className="mx-auto w-full max-w-[58rem] px-4 pb-20 pt-6 sm:px-6 sm:pt-8">
            {course.staff ? <p className="mb-4 rounded-md border border-accent-ink/25 bg-accent-wash px-3.5 py-2.5 text-[13.5px] text-accent-ink">{t.dashboard.staffNote}</p> : null}
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-fg-muted">
                  <Link href={`/learn/${course.slug}#module-${mod.slug}`} className="underline-offset-4 hover:underline">
                    {mod.title}
                  </Link>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                    {t.lesson.types[lesson.type]}
                  </span>
                  {lesson.minutes ? <span className="tabular">{fmt(a.dashboard.minutes, { n: lesson.minutes })}</span> : null}
                  {index >= 0 ? <span className="tabular">{fmt(a.player.lessonOf, { a: index + 1, b: flat.length })}</span> : null}
                </p>
                <h1 className="mt-2 text-title-lg">{lesson.title}</h1>
              </div>
              {lesson.type !== "quiz" ? (
                <MarkComplete lessonId={lesson.id} done={lesson.completed} label={t.lesson.markComplete} doneLabel={t.lesson.completed} savingLabel={t.lesson.saving} errorLabel={t.lesson.saveError} />
              ) : null}
            </div>

            <nav aria-label={t.lesson.next} className="mt-5 flex items-stretch gap-3">
              {prev ? (
                <Link href={prev.href} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-white px-3.5 py-2 text-[14px] transition-colors hover:border-ink">
                  <ArrowLeft className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-[12px] text-fg-subtle">{t.lesson.previous}</span>
                    <span className="block truncate font-medium">{prev.title}</span>
                  </span>
                </Link>
              ) : (
                <span className="flex-1" />
              )}
              {next ? (
                <Link href={next.href} className="flex min-h-11 min-w-0 flex-1 items-center justify-end gap-2 rounded-md border border-ink bg-ink px-3.5 py-2 text-right text-[14px] text-fg-inverse transition-colors hover:bg-ink-3">
                  <span className="min-w-0">
                    <span className="block text-[12px] text-fg-inverse-muted">{t.lesson.next}</span>
                    <span className="block truncate font-medium">{next.title}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                </Link>
              ) : (
                <span className="flex flex-1 items-center justify-end text-right text-[13.5px] text-fg-muted">{course.lessonCount > 0 && course.completedCount >= course.lessonCount ? a.player.courseComplete : ""}</span>
              )}
            </nav>

            <div className="mt-8">
              <LessonTabs tabs={tabs} label={lesson.title} />
            </div>

            <div className="mt-12 border-t border-line pt-6 text-[14px] leading-relaxed text-fg-muted">
              <p>
                {t.lesson.help} <ContactLink contact={site.contact} t={dict.forms.direct} className="font-medium text-accent-ink underline-offset-4 hover:underline" />
              </p>
              {site.whatsapp ? (
                <WhatsAppButton config={site.whatsapp} context="portal" locale={locale} course={course.title} variant="link" size="md" className="mt-2">
                  {t.lesson.instructor}
                </WhatsAppButton>
              ) : null}
              <p className="mt-3 text-[13px] text-fg-subtle">{t.lesson.progressNote}</p>
            </div>
          </div>
        </main>
      </PlayerLayout>
    </>
  );
}

function Files({ items, t }: { items: LessonResource[]; t: { lesson: { download: string; openLink: string }; app: { exercise: { solutionFile: string } } } }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((r) => (
        <li key={r.id}>
          <a
            href={r.kind === "file" ? `/api/learn/file/${r.id}` : (r.url ?? "#")}
            {...(r.kind === "link" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="flex min-h-14 items-center gap-3 rounded-lg border border-line bg-white px-3.5 py-3 text-[14.5px] transition-colors hover:border-ink"
          >
            <span aria-hidden className="grid h-9 w-11 shrink-0 place-items-center rounded bg-paper-2 text-[11px] font-semibold tracking-wide text-fg-muted">
              {r.kind === "file" ? extension(r.filename).slice(0, 4) || "FILE" : "URL"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{r.title}</span>
              <span className="block text-[12.5px] text-fg-subtle">
                {r.solution ? `${t.app.exercise.solutionFile} ` : ""}
                {r.kind === "file" ? sizeLabel(r.size) : t.lesson.openLink}
              </span>
            </span>
            {r.kind === "file" ? <Download className="h-4 w-4 shrink-0 text-accent-ink" aria-label={t.lesson.download} /> : <ExternalLink className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />}
          </a>
        </li>
      ))}
    </ul>
  );
}
