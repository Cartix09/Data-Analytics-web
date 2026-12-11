import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/legal/LegalPage";

export const generateMetadata = () => pageMetadata("terms", "/legal/terms");

export default async function TermsPage() {
  const locale = await getLocale();
  const [dict, site] = await Promise.all([getPageDict(locale), getSiteConfig()]);
  return <LegalPage doc={dict.legal.terms} legal={dict.legal} locale={locale} contact={site.contact} direct={dict.forms.direct} />;
}
