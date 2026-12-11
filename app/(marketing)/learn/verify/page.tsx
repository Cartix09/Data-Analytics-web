import { redirect } from "next/navigation";
import { getLocale } from "@/lib/i18n";
import { getPageDict } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { isNonceUsed, verifyToken } from "@/lib/auth/tokens";
import { portalMode } from "@/lib/portal/config";
import { confirmSignIn } from "@/app/actions/portal";
import { PortalHero } from "@/components/learn/PortalHero";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";

export const generateMetadata = () => pageMetadata("learn", "/learn/verify", { noindex: true });

/** Shows a confirm button; the token is only consumed by the POST (see app/actions/portal.ts). */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (portalMode() === "off") redirect("/learn");
  const res = verifyToken("magic", token);
  if (!res.ok) redirect(`/learn?error=${res.reason}`);
  if (await isNonceUsed(res.payload.n)) redirect("/learn?error=used");

  const t = (await getPageDict(await getLocale())).learn;
  return (
    <>
      <PortalHero kicker={t.eyebrow} title={t.verify.title} subtitle={t.verify.body} />
      <Section tone="paper" spacing="tight">
        <form action={confirmSignIn} className="mx-auto max-w-[30rem] rounded-xl border border-line bg-white p-6 shadow-card sm:p-8">
          <input type="hidden" name="token" value={token} />
          <p className="text-[14px] text-fg-muted">{t.verify.for}</p>
          <p className="mt-1 break-all text-[16px] font-medium">{res.payload.e}</p>
          <Button type="submit" size="lg" className="mt-6 w-full" arrow>
            {t.verify.button}
          </Button>
        </form>
      </Section>
    </>
  );
}
