import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { ChevronRight } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { bootcampSections } from "@/lib/server/bootcamp-admin";
import { BOOTCAMP_TEXT_SECTIONS } from "@/lib/cms/bootcamp-schema";
import { BootcampNav } from "@/components/admin/bootcamp/BootcampNav";
import { Badge, Card, PageHeader, relTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Bootcamp page text" };

export default async function BootcampContentPage() {
  await requireStaffPage("content.edit");
  const { sections } = await bootcampSections();
  const texts = sections.filter((s) => BOOTCAMP_TEXT_SECTIONS.includes(s.def));
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/admin/bootcamp", label: "Bootcamp 2027" }]}
        title="Page text"
        description="Every text on /bootcamp, in the order of the page, in Azerbaijani and English. Save drafts, preview them, then publish: visitors see a change on their next page view."
      />
      <BootcampNav active="/admin/bootcamp/content" />
      <Card padded={false}>
        <ol className="divide-y divide-line" data-testid="bc-admin-sections">
          {texts.map((s, i) => (
            <li key={s.def.key}>
              <Link href={`/admin/bootcamp/content/${s.def.key}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper/60 sm:px-6">
                <span className="tabular w-6 shrink-0 text-[13px] text-fg-subtle">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-medium">{s.def.title}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-fg-muted">{s.def.description}</span>
                </span>
                <span className="hidden flex-col items-end gap-1 sm:flex">
                  {s.errors ? (
                    <Badge tone="danger">{s.errors === 1 ? "1 problem" : `${s.errors} problems`}</Badge>
                  ) : s.state === "changes" ? (
                    <Badge tone="warning">Unpublished changes</Badge>
                  ) : s.state === "published" ? (
                    <Badge tone="success">Published</Badge>
                  ) : (
                    <Badge>Built-in text</Badge>
                  )}
                  {s.publishedAt ? <span className="text-[12px] text-fg-subtle">published {relTime(s.publishedAt)}</span> : null}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
              </Link>
            </li>
          ))}
        </ol>
      </Card>
      <p className="mt-4 text-[13px] text-fg-subtle">Prices, dates, places and contacts are under Offer and prices. Modules are under Modules.</p>
    </>
  );
}
