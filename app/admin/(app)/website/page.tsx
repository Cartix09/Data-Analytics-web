import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { ChevronRight } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { sectionOverview } from "@/lib/server/content-admin";
import { Badge, Card, PageHeader, LinkButton, relTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Website content" };

const GROUPS = ["Pages", "Consulting", "Corporate training", "Portfolio", "About", "Resources", "Contact and links"] as const;

export default async function WebsitePage() {
  await requireStaffPage("content.edit");
  const sections = await sectionOverview();
  const changes = sections.filter((s) => s.state === "changes").length;
  return (
    <>
      <PageHeader
        title="Website content"
        description="Every editable part of the public website, in English and Azerbaijani. Changes are saved as drafts and go live when you publish."
        actions={<LinkButton href="/admin/translations">Interface text and SEO</LinkButton>}
      />
      {changes ? (
        <p className="mb-6 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-[14px] text-[#7a5410]">
          {changes} {changes === 1 ? "section has" : "sections have"} unpublished changes.
        </p>
      ) : null}
      <div className="space-y-6">
        {GROUPS.map((g) => {
          const list = sections.filter((s) => s.def.group === g);
          if (!list.length) return null;
          return (
            <Card key={g} title={g} padded={false}>
              <ul className="divide-y divide-line">
                {list.map((s) => (
                  <li key={s.def.key}>
                    <Link href={`/admin/website/${s.def.key}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper/60 sm:px-6">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14.5px] font-medium">{s.def.title}</span>
                        <span className="mt-0.5 block truncate text-[13px] text-fg-muted">{s.def.description}</span>
                      </span>
                      <span className="hidden flex-col items-end gap-1 sm:flex">
                        {s.state === "changes" ? <Badge tone="warning">Unpublished changes</Badge> : s.state === "published" ? <Badge tone="success">Live</Badge> : <Badge>Built-in text</Badge>}
                        <span className="text-[12px] text-fg-subtle">
                          {s.missingAz ? `${s.translation}% translated` : "Fully translated"}
                          {s.publishedAt ? ` · published ${relTime(s.publishedAt)}` : ""}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </>
  );
}
