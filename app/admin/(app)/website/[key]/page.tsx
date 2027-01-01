import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { contentRevisions, editorStart, entryState, publicImages, sectionByKey } from "@/lib/server/content-admin";
import { publicMediaUrl } from "@/lib/cms/store";
import { buildEntries } from "@/lib/cms/seed";
import { SectionEditor } from "@/components/admin/content/SectionEditor";
import { RevisionList } from "@/components/admin/content/RevisionList";
import { Card, LinkButton, PageHeader, fmtDate } from "@/components/admin/ui";

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  return { title: sectionByKey((await params).key)?.title ?? "Section" };
}

export default async function SectionPage({ params }: { params: Promise<{ key: string }> }) {
  const user = await requireStaffPage("content.edit");
  const { key } = await params;
  const def = sectionByKey(key);
  if (!def) notFound();
  const [state, revisions, images, services] = await Promise.all([entryState(key), contentRevisions(key), publicImages(), entryState("services")]);
  const start = editorStart(state);
  const servicesData = (services.published ?? (buildEntries().services as Record<string, unknown>)) as { items?: { slug?: string; title?: { en?: string } }[] };
  const serviceOptions = (servicesData.items ?? []).filter((s) => s.slug).map((s) => ({ value: s.slug!, label: s.title?.en || s.slug! }));

  return (
    <>
      <PageHeader
        crumbs={[{ href: "/admin/website", label: "Website content" }]}
        title={def.title}
        description={
          <>
            {def.description}
            {state.publishedAt ? (
              <span className="mt-1 block text-[13px] text-fg-subtle">
                Last published {fmtDate(state.publishedAt, true)}
                {state.publishedBy ? ` by ${state.publishedBy}` : ""}
              </span>
            ) : (
              <span className="mt-1 block text-[13px] text-fg-subtle">The site currently shows the built-in text for this section.</span>
            )}
          </>
        }
        actions={
          <LinkButton href={def.path} external size="sm">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden /> View live page
          </LinkButton>
        }
      />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <SectionEditor
          def={def}
          initial={start.data}
          source={start.source}
          since={state.draftUpdatedAt}
          hasPublished={!!state.published}
          images={images.map((i) => ({ id: i.id, url: publicMediaUrl(i.storage_key), filename: i.filename, alt: i.alt_en ?? "" }))}
          serviceOptions={serviceOptions}
          canPublish={can(user.role, "content.publish")}
        />
        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card title="Version history" description="Every publish is kept. Load one into the draft to review and republish it.">
            <RevisionList sectionKey={key} revisions={revisions} hasPublished={!!state.published} canPublish={can(user.role, "content.publish")} />
          </Card>
        </aside>
      </div>
    </>
  );
}
