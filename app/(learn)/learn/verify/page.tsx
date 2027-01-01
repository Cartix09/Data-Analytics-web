import { redirect } from "next/navigation";
import { getLocale } from "@/lib/i18n";
import { getPageDict } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { inspectToken } from "@/lib/server/auth";
import { confirmSignIn } from "@/app/actions/portal";
import { LearnHeader } from "@/components/learn/LearnHeader";
import { AuthScreen } from "@/components/learn/AuthScreen";
import { Button } from "@/components/ui/Button";

export const generateMetadata = () => pageMetadata("learn", "/learn/verify", { noindex: true });

/** Shows a confirm button; the token is only consumed by the POST (see app/actions/portal.ts). */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const res = await inspectToken(token);
  if (res.state !== "valid") redirect(`/learn?error=${res.state}`);

  const locale = await getLocale();
  const dict = await getPageDict(locale);
  const t = dict.learn;
  return (
    <>
      <LearnHeader locale={locale} dict={dict} />
      <AuthScreen title={t.verify.title} subtitle={t.verify.body}>
        <form action={confirmSignIn} className="rounded-xl border border-line bg-white p-6 sm:p-8">
          <input type="hidden" name="token" value={token} />
          <p className="text-[14px] text-fg-muted">{t.verify.for}</p>
          <p className="mt-1 break-all text-[16px] font-medium">{res.email}</p>
          <Button type="submit" size="lg" className="mt-6 w-full" arrow>
            {t.verify.button}
          </Button>
        </form>
      </AuthScreen>
    </>
  );
}
