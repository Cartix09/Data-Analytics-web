import { notFound, redirect } from "next/navigation";
import { ContactLink } from "@/components/forms/FormStatus";
import { ArrowLeft, ArrowRight, Download, ExternalLink } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { requirePortalUser } from "@/lib/server/portal-guard";
import { lessonView } from "@/lib/server/learning";
import { drivePreviewUrl, driveViewUrl, youTubeEmbedUrl, youTubeWatchUrl } from "@/lib/video";
import { fmt } from "@/lib/locale";
import { EmbedPlayer } from "@/components/learn/EmbedPlayer";
import { GoogleAccountForm } from "@/components/learn/GoogleAccountForm";
import { WhatsAppButton } from "@/components/contact/WhatsAppButton";
import { PortalHero } from "@/components/learn/PortalHero";
import { MarkComplete } from "@/components/learn/Progress";
import { VideoPlayer } from "@/components/learn/VideoPlayer";
import { Markdown } from "@/components/learn/Markdown";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";

export const generateMetadata = () => pageMetadata("learn", "/learn", { noindex: true });

const sizeLabel = (n: number | null) => (!n ? "" : n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default async function LessonPage({ params }: { params: Promise<{ courseSlug: string; moduleSlug: string; lessonSlug: string }> }) {
  const user = await requirePortalUser();
  const { courseSlug, moduleSlug, lessonSlug } = await params;
  const locale = await getLocale();
  const [dict, site, view] = await Promise.all([getPageDict(locale), getSiteConfig(), lessonView(user, courseSlug, moduleSlug, lessonSlug, locale)]);
  // Locked module: no lesson data is rendered at all.
  if (view === "locked") redirect(`/learn/${courseSlug}/${moduleSlug}`);
  if (!view) notFound();

  const t = dict.learn;
  const { course, module: mod, lesson, resources, prev, next } = view;
  const v = lesson.video;
  const pl = t.lesson.player;
  const hasVideo = v.kind !== "none";
  const base = `/learn/${course.slug}/${mod.slug}`;

  return (
    <>
      <PortalHero
        kicker={`${mod.title} · ${t.lesson.types[lesson.type]}${lesson.minutes ? ` · ${lesson.minutes} ${dict.common.minutes}` : ""}`}
        title={lesson.title}
        back={{ href: base, label: mod.title }}
      />
      <Section tone="paper" spacing="tight">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            {v.kind === "gdrive" && v.shareState === "pending" ? (
              <div role="status" className="mb-4 rounded-lg border border-accent/30 bg-accent-wash px-4 py-3 text-[14px]">
                <p className="font-medium text-accent-ink">{pl.pendingTitle}</p>
                <p className="mt-1 text-fg-muted">{fmt(pl.pendingBody, { email: v.googleEmail ?? "" })}</p>
              </div>
            ) : null}
            {v.kind === "r2" ? (
              <VideoPlayer lessonId={lesson.id} start={lesson.positionSeconds} title={lesson.title} errorLabel={t.lesson.videoError} />
            ) : v.kind === "gdrive" ? (
              <EmbedPlayer src={drivePreviewUrl(v.fileId)} title={lesson.title} playLabel={pl.play} note={pl.loadNote} />
            ) : v.kind === "youtube" ? (
              <EmbedPlayer src={youTubeEmbedUrl(v.id)} title={lesson.title} playLabel={pl.play} note={pl.loadNote} />
            ) : v.kind === "external" && v.embed ? (
              <EmbedPlayer src={v.embed} title={lesson.title} playLabel={pl.play} note={pl.loadNote} />
            ) : v.kind === "external" || (lesson.type === "external" && lesson.videoUrl) ? (
              <div className="rounded-xl border border-line bg-white p-6">
                <p className="text-[15px] text-fg-muted">{lesson.type === "external" ? lesson.summary || t.lesson.externalVideo : t.lesson.externalVideo}</p>
                <Button href={v.kind === "external" ? v.url : lesson.videoUrl!} className="mt-4" arrow="external">
                  {lesson.type === "external" ? t.lesson.openLink : t.lesson.openVideo}
                </Button>
              </div>
            ) : lesson.type === "video" ? (
              <div className="rounded-xl border border-dashed border-line-strong bg-white p-6 text-[15px] text-fg-muted">{t.lesson.noVideo}</div>
            ) : null}
            {v.kind === "gdrive" || v.kind === "youtube" ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                <a
                  href={v.kind === "gdrive" ? driveViewUrl(v.fileId) : youTubeWatchUrl(v.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-accent-ink underline-offset-4 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden /> {v.kind === "gdrive" ? pl.openDrive : pl.openYouTube}
                </a>
              </div>
            ) : null}
            {v.kind === "gdrive" ? (
              <details className="mt-2 rounded-lg border border-line bg-white">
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
            ) : null}

            {lesson.summary && lesson.type !== "external" ? <p className="mt-6 max-w-prose text-[16.5px] leading-relaxed text-fg-muted">{lesson.summary}</p> : null}
            {lesson.body ? (
              <div className={hasVideo || lesson.videoUrl ? "mt-8" : ""}>
                <Markdown source={lesson.body} />
              </div>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <MarkComplete lessonId={lesson.id} done={lesson.completed} label={t.lesson.markComplete} doneLabel={t.lesson.completed} savingLabel={t.lesson.saving} errorLabel={t.lesson.saveError} />
              <span className="text-[13px] text-fg-subtle">{t.lesson.progressNote}</span>
            </div>
            <nav className="mt-10 grid gap-3 border-t border-line pt-6 sm:grid-cols-2" aria-label={t.course.modules}>
              {prev ? (
                <a href={prev.href} className="lift group rounded-lg border border-line bg-white p-4">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] text-fg-muted">
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {t.lesson.previous}
                  </span>
                  <span className="mt-1 block text-[15px] font-medium">{prev.title}</span>
                </a>
              ) : (
                <span />
              )}
              {next ? (
                <a href={next.href} className="lift group rounded-lg border border-line bg-white p-4 text-right">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] text-fg-muted">
                    {t.lesson.next} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <span className="mt-1 block text-[15px] font-medium">{next.title}</span>
                </a>
              ) : null}
            </nav>
          </div>
          <aside className="space-y-4 lg:col-span-4">
            {resources.length ? (
              <div className="rounded-xl border border-line bg-white p-6">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{t.lesson.materials}</p>
                <ul className="mt-4 space-y-2">
                  {resources.map((r) => (
                    <li key={r.id}>
                      <a
                        href={r.kind === "file" ? `/api/learn/file/${r.id}` : (r.url ?? "#")}
                        {...(r.kind === "link" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-line px-3.5 py-3 text-[14.5px] hover:border-line-strong"
                      >
                        <span className="min-w-0">
                          <span className="block truncate">{r.title}</span>
                          {r.kind === "file" && r.size ? <span className="block text-[12.5px] text-fg-subtle">{sizeLabel(r.size)}</span> : null}
                        </span>
                        {r.kind === "file" ? <Download className="h-4 w-4 shrink-0 text-accent-ink" aria-label={t.lesson.download} /> : <ExternalLink className="h-3.5 w-3.5 shrink-0 text-fg-subtle" aria-hidden />}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="text-[14px] leading-relaxed text-fg-muted">
              {t.lesson.help}{" "}
              <ContactLink contact={site.contact} t={dict.forms.direct} className="font-medium text-accent-ink underline-offset-4 hover:underline" />
            </p>
            {site.whatsapp ? (
              <WhatsAppButton config={site.whatsapp} context="portal" locale={locale} course={course.title} size="md" className="w-full">
                {t.lesson.instructor}
              </WhatsAppButton>
            ) : null}
          </aside>
        </div>
      </Section>
    </>
  );
}
