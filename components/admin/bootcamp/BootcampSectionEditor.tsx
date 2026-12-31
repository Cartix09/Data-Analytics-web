import { ExternalLink } from "lucide-react";
import { can } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/server/auth";
import { contentRevisions, editorStart, entryState, publicImages } from "@/lib/server/content-admin";
import { publicMediaUrl } from "@/lib/cms/store";
import type { SectionDef } from "@/lib/cms/schema";
import { SectionEditor } from "@/components/admin/content/SectionEditor";
import { RevisionList } from "@/components/admin/content/RevisionList";
import { Card, LinkButton, PageHeader, fmtDate } from "@/components/admin/ui";
import { BootcampNav } from "./BootcampNav";

/**
 * A bootcamp section in the same editor as the website sections: drafts,
 * preview, publish with checks, version history.
 */
export async function BootcampSectionEditor({ user, def, active, crumbs }: { user: SessionUser; def: SectionDef; active: "/admin/bootcamp/offer" | "/admin/bootcamp/content"; crumbs: { href: string; label: string }[] }) {
  const [state, revisions, images] = await Promise.all([entryState(def.key), contentRevisions(def.key), publicImages()]);
  const start = editorStart(state);
  return (
    <>
      <PageHeader
        crumbs={crumbs}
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
              <span className="mt-1 block text-[13px] text-fg-subtle">Not published yet: the page shows the built-in text from Alish&apos;s draft. Both languages must be filled in to publish.</span>
            )}
          </>
        }
        actions={
          <LinkButton href={`/admin/preview?path=${encodeURIComponent(def.path.split("#")[0])}`} external size="sm">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open the page with drafts
          </LinkButton>
        }
      />
      <BootcampNav active={active} />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <SectionEditor
          def={def}
          initial={start.data}
          source={start.source}
          since={state.draftUpdatedAt}
          hasPublished={!!state.published}
          images={images.map((i) => ({ id: i.id, url: publicMediaUrl(i.storage_key), filename: i.filename, alt: i.alt_en ?? "" }))}
          serviceOptions={[]}
          canPublish={can(user.role, "content.publish")}
        />
        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card title="Version history" description="Every publish is kept. Load one into the draft to review and republish it.">
            <RevisionList sectionKey={def.key} revisions={revisions} hasPublished={!!state.published} canPublish={can(user.role, "content.publish")} />
          </Card>
        </aside>
      </div>
    </>
  );
}
