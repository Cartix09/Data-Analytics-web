import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/legal/LegalPage";

export const generateMetadata = () => pageMetadata("privacy", "/legal/privacy");

export default async function PrivacyPage() {
  const locale = await getLocale();
  const [dict, site] = await Promise.all([getPageDict(locale), getSiteConfig()]);
  return <LegalPage doc={dict.legal.privacy} legal={dict.legal} locale={locale} contact={site.contact} direct={dict.forms.direct} />;
}
