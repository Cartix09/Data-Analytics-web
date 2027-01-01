import { getLocale } from "@/lib/i18n";
import { getPageDict } from "@/lib/content";
import { currentUser } from "@/lib/server/auth";
import { LearnHeader } from "@/components/learn/LearnHeader";
import { Button } from "@/components/ui/Button";

/** A missing course or lesson inside the learning area: back to the student's courses, not the homepage. */
export default async function LearnNotFound() {
  const locale = await getLocale();
  const [dict, user] = await Promise.all([getPageDict(locale), currentUser()]);
  const t = dict.learn.app.locked;
  return (
    <>
      <LearnHeader locale={locale} dict={dict} user={user} />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[40rem] px-4 pb-20 pt-14 outline-none">
        <p className="text-[14px] font-medium tabular text-fg-muted">404</p>
        <h1 className="mt-2 text-display-sm">{t.notFoundTitle}</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-fg-muted">{t.notFoundBody}</p>
        <Button href="/learn" className="mt-8">
          {t.notFoundBack}
        </Button>
      </main>
    </>
  );
}
