import { redirect } from "next/navigation";
import { getLocale } from "@/lib/i18n";
import { getPageDict } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { inspectToken } from "@/lib/server/auth";
import { confirmSignIn } from "@/app/actions/portal";
import { PortalHero } from "@/components/learn/PortalHero";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";

export const generateMetadata = () => pageMetadata("learn", "/learn/verify", { noindex: true });

/** Shows a confirm button; the token is only consumed by the POST (see app/actions/portal.ts). */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const res = await inspectToken(token);
  if (res.state !== "valid") redirect(`/learn?error=${res.state}`);

  const t = (await getPageDict(await getLocale())).learn;
  return (
    <>
      <PortalHero kicker={t.eyebrow} title={t.verify.title} subtitle={t.verify.body} />
      <Section tone="paper" spacing="tight">
        <form action={confirmSignIn} className="mx-auto max-w-[30rem] rounded-xl border border-line bg-white p-6 shadow-card sm:p-8">
          <input type="hidden" name="token" value={token} />
          <p className="text-[14px] text-fg-muted">{t.verify.for}</p>
          <p className="mt-1 break-all text-[16px] font-medium">{res.email}</p>
          <Button type="submit" size="lg" className="w-full mt-6" arrow>
            {t.verify.button}
          </Button>
        </form>
      </Section>
    </>
  );
}
