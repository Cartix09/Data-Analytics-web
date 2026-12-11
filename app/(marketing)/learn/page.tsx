import Link from "next/link";
import { ContactLink } from "@/components/forms/FormStatus";
import { Lock, LogOut } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { fmt } from "@/lib/locale";
import { sessionEmail } from "@/lib/auth/session";
import { portalMode } from "@/lib/portal/config";
import { studentCourses } from "@/lib/portal/data";
import { signOut } from "@/app/actions/portal";
import { PortalHero } from "@/components/learn/PortalHero";
import { SignInForm } from "@/components/learn/SignInForm";
import { ProgressSummary } from "@/components/learn/Progress";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";

export const generateMetadata = () => pageMetadata("learn", "/learn", { noindex: true });

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const locale = await getLocale();
  const [{ error }, dict, site] = await Promise.all([searchParams, getPageDict(locale), getSiteConfig()]);
  const t = dict.learn;
  const mode = portalMode();
  const email = mode === "off" ? null : await sessionEmail();

  /* -------- Signed out -------- */
  if (!email) {
    const linkError = error === "expired" || error === "invalid" || error === "used" ? t.errors[error] : null;
    return (
      <>
        <PortalHero kicker={t.eyebrow} title={mode === "off" ? t.signIn.notConfiguredTitle : t.signIn.title} subtitle={mode === "off" ? t.signIn.notConfiguredBody : t.signIn.subtitle} />
        <Section tone="paper" spacing="tight">
          <div className="mx-auto max-w-[30rem]">
            {mode === "off" ? (
              <Button href="/login" size="lg" arrow>
                {t.signIn.hubCta}
              </Button>
            ) : (
              <div className="rounded-xl border border-line bg-white p-6 shadow-card sm:p-8">
                {linkError ? (
                  <p role="alert" className="mb-6 rounded-md border border-warning/30 bg-warning/10 px-3.5 py-3 text-[14px] text-[#7a5410]">
                    {linkError}
                  </p>
                ) : null}
                <SignInForm t={t.signIn} errors={t.errors} />
                {mode === "demo" ? <p className="mt-6 rounded-md bg-paper-2 px-3.5 py-3 text-[13px] text-fg-muted">{t.signIn.devNote}</p> : null}
              </div>
            )}
            <p className="mt-6 text-[14px] leading-relaxed text-fg-muted">
              {t.signIn.help}{" "}
              <ContactLink contact={site.contact} t={dict.forms.direct} className="font-medium text-accent-ink underline-offset-4 hover:underline" />
            </p>
          </div>
        </Section>
      </>
    );
  }

  /* -------- Signed in -------- */
  const courses = await studentCourses(email, locale);
  return (
    <>
      <PortalHero
        kicker={t.eyebrow}
        title={t.dashboard.welcome}
        subtitle={
          <p>
            {t.dashboard.signedInAs} <span className="font-medium text-fg-inverse">{email}</span>
          </p>
        }
        aside={
          <form action={signOut}>
            <Button type="submit" variant="outline-dark" size="sm">
              <span className="inline-flex items-center gap-2">
                <LogOut className="h-3.5 w-3.5" aria-hidden />
                {t.dashboard.signOut}
              </span>
            </Button>
          </form>
        }
      />
      <Section tone="paper" spacing="tight">
        {courses.length === 0 ? (
          <div className="max-w-xl rounded-xl border border-line bg-white p-8">
            <p className="text-title">{t.dashboard.noAccessTitle}</p>
            <p className="mt-2 text-[15.5px] leading-relaxed text-fg-muted">
              {t.dashboard.noAccessBody}{" "}
              <ContactLink contact={site.contact} t={dict.forms.direct} className="font-medium text-accent-ink underline-offset-4 hover:underline" />
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <p className="max-w-2xl text-[15.5px] text-fg-muted">{t.dashboard.intro}</p>
            {courses.map((c) => {
              const unlocked = c.modules.filter((m) => m.unlocked);
              const lessonIds = unlocked.flatMap((m) => m.lessons.map((l) => `${c.slug}/${m.slug}/${l.slug}`));
              const firstModule = unlocked[0];
              return (
                <article key={c.slug} className="overflow-hidden rounded-xl border border-line bg-white">
                  <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_16rem] md:items-end">
                    <div>
                      <h2 className="text-display-sm">{c.title}</h2>
                      {c.summary ? <p className="mt-3 text-[15.5px] text-fg-muted">{c.summary}</p> : null}
                      <p className="mt-3 text-[13.5px] text-fg-subtle">
                        {fmt(t.dashboard.modulesUnlocked, { a: unlocked.length, b: c.modules.length })}
                        {c.accessEnd ? ` · ${t.dashboard.accessUntil} ${c.accessEnd}` : ""}
                      </p>
                    </div>
                    <div>
                      <ProgressSummary ids={lessonIds} template={t.dashboard.progress} />
                      {firstModule ? (
                        <Button href={`/learn/${c.slug}`} className="mt-4 w-full" arrow>
                          {t.dashboard.continue}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <ol className="divide-y divide-line border-t border-line">
                    {c.modules.map((m, i) => (
                      <li key={m.slug}>
                        {m.unlocked ? (
                          <Link href={`/learn/${c.slug}/${m.slug}`} className="group flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-paper sm:px-8">
                            <span className="flex items-baseline gap-4">
                              <span className="tabular font-mono text-[12.5px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                              <span className="text-[15.5px] font-medium">{m.title}</span>
                            </span>
                            <span className="text-[13.5px] font-medium text-accent-ink">{t.dashboard.open}</span>
                          </Link>
                        ) : (
                          <div className="flex items-center justify-between gap-4 px-6 py-4 sm:px-8">
                            <span className="flex items-baseline gap-4 text-fg-subtle">
                              <span className="tabular font-mono text-[12.5px]">{String(i + 1).padStart(2, "0")}</span>
                              <span className="text-[15.5px]">{m.title}</span>
                            </span>
                            <Chip tone="muted">
                              <Lock className="h-3 w-3" aria-hidden /> {t.dashboard.locked}
                            </Chip>
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                </article>
              );
            })}
          </div>
        )}
      </Section>
    </>
  );
}
