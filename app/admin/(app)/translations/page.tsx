import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { entryState, sectionOverview } from "@/lib/server/content-admin";
import { en } from "@/content/i18n/en";
import { az } from "@/content/i18n/az";
import { flattenText, textAt } from "@/lib/cms/ui-text";
import { UiTextEditor } from "@/components/admin/content/UiTextEditor";
import { Badge, Card, PageHeader, Table, Td, Th } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Translations" };

export default async function TranslationsPage() {
  const user = await requireStaffPage("content.edit");
  const [ui, sections] = await Promise.all([entryState("ui"), sectionOverview()]);
  const rows = flattenText(en).map(({ path, value }) => ({ path, en: value, az: String(textAt(az, path) ?? "") }));
  const start = (ui.draft ?? ui.published ?? { en: {}, az: {} }) as { en: Record<string, string>; az: Record<string, string> };
  return (
    <>
      <PageHeader
        title="Translations"
        description="Translation status of every website section, and all interface text: buttons, page titles, search descriptions, footer and form labels, in English and Azerbaijani."
      />
      <Card title="Website sections" description="Where Azerbaijani text is missing, Azerbaijani visitors see the English text." padded={false} className="mb-8">
        <Table>
          <thead>
            <tr>
              <Th>Section</Th>
              <Th>Azerbaijani</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {sections.map((s) => (
              <tr key={s.def.key}>
                <Td>
                  <Link href={`/admin/website/${s.def.key}`} className="font-medium hover:underline underline-offset-4">
                    {s.def.title}
                  </Link>
                </Td>
                <Td>
                  <span className="flex items-center gap-3">
                    <span className="h-1.5 w-24 overflow-hidden rounded-full bg-paper-2" aria-hidden>
                      <span className="block h-full rounded-full bg-accent-ink" style={{ width: `${s.translation}%` }} />
                    </span>
                    <span className="tabular text-[13px] text-fg-muted">{s.translation}%{s.missingAz ? ` · ${s.missingAz} missing` : ""}</span>
                  </span>
                </Td>
                <Td>{s.state === "changes" ? <Badge tone="warning">Unpublished changes</Badge> : s.state === "published" ? <Badge tone="success">Live</Badge> : <Badge>Built-in text</Badge>}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
      <h2 className="mb-3 text-[17px] font-semibold">Interface text</h2>
      <UiTextEditor rows={rows} initial={start} since={ui.draftUpdatedAt} canPublish={can(user.role, "content.publish")} />
    </>
  );
}
