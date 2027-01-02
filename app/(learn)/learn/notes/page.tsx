import Link from "@/components/ui/DynamicLink";
import { getLocale } from "@/lib/i18n";
import { getPageDict } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { fmt } from "@/lib/locale";
import { requirePortalUser } from "@/lib/server/portal-guard";
import { portalCourses } from "@/lib/server/learning";
import { studentNotes } from "@/lib/server/learning-stats";
import { longDate } from "@/lib/learn-format";
import { noteParts } from "@/lib/notes";
import { LearnHeader } from "@/components/learn/LearnHeader";

export const generateMetadata = () => pageMetadata("learn", "/learn", { noindex: true });

/** Every note the student has written, grouped by course, with timestamps that open the lesson at that moment. */
export default async function NotesPage() {
  const user = await requirePortalUser();
  const locale = await getLocale();
  const dict = await getPageDict(locale);
  const t = dict.learn.app.notes;
  const courses = await portalCourses(user, locale);
  const notes = await studentNotes(user.id, courses);
  const byCourse = new Map<string, typeof notes>();
  for (const n of notes) byCourse.set(n.course, [...(byCourse.get(n.course) ?? []), n]);

  return (
    <>
      <LearnHeader locale={locale} dict={dict} user={user} current="notes" />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[52rem] px-4 pb-20 pt-8 outline-none sm:px-6 sm:pt-10">
        <h1 className="text-display-sm">{t.title}</h1>
        <p className="mt-3 max-w-prose text-[16px] leading-relaxed text-fg-muted">{t.intro}</p>
        {!notes.length ? (
          <div className="mt-8 rounded-xl border border-dashed border-line-strong bg-white p-8 text-[15px] text-fg-muted">
            <p>{t.empty}</p>
            <Link href="/learn" className="mt-4 inline-block font-medium text-accent-ink underline-offset-4 hover:underline">
              {dict.learn.app.nav.courses}
            </Link>
          </div>
        ) : (
          [...byCourse.entries()].map(([course, list]) => (
            <section key={course} className="mt-10" aria-label={course}>
              <h2 className="text-title">{course}</h2>
              <ul className="mt-4 space-y-4">
                {list.map((n) => (
                  <li key={n.lessonId} className="rounded-xl border border-line bg-white p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <Link href={n.href} className="text-[15.5px] font-semibold underline-offset-4 hover:underline">
                        {n.lesson}
                      </Link>
                      <span className="text-[12.5px] text-fg-subtle">{fmt(t.edited, { date: longDate(n.updatedAt, locale) })}</span>
                    </div>
                    <p className="mt-0.5 text-[13px] text-fg-muted">{n.module}</p>
                    <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed">
                      {noteParts(n.body).map((p, i) =>
                        "at" in p ? (
                          <Link key={i} href={`${n.href}?t=${p.at}`} aria-label={fmt(t.jump, { time: p.label })} className="rounded bg-accent-wash px-1.5 py-0.5 text-[13px] font-medium tabular text-accent-ink hover:bg-accent-ink hover:text-white">
                            {p.label}
                          </Link>
                        ) : (
                          <span key={i}>{p.text}</span>
                        )
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </>
  );
}
