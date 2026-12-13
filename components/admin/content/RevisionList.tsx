"use client";

import { restoreRevision, revertToBuiltIn } from "@/app/admin/actions/content";
import { ActionButton } from "../client";

const when = (ms: number) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Warsaw" }).format(new Date(ms));

export function RevisionList({ sectionKey, revisions, hasPublished, canPublish }: { sectionKey: string; revisions: { id: number; published_at: number; name: string | null; email: string | null }[]; hasPublished: boolean; canPublish: boolean }) {
  return (
    <div>
      {revisions.length ? (
        <ol className="space-y-3">
          {revisions.map((r, i) => (
            <li key={r.id} className="flex items-start justify-between gap-3 text-[13px]">
              <span>
                <span className="block font-medium">{when(r.published_at)}</span>
                <span className="text-fg-subtle">
                  {r.name || r.email || "Seed"}
                  {i === 0 && hasPublished ? " · live" : ""}
                </span>
              </span>
              {i > 0 || !hasPublished ? (
                <ActionButton action={() => restoreRevision(sectionKey, r.id)} variant="ghost" confirm={{ title: "Load this version into the draft?", body: "Your current draft is replaced by this version. Nothing changes on the live site until you publish.", confirmLabel: "Load version" }}>
                  Load
                </ActionButton>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-[13px] text-fg-muted">No versions published from the admin panel yet.</p>
      )}
      {hasPublished && canPublish ? (
        <div className="mt-5 border-t border-line pt-4">
          <ActionButton
            action={() => revertToBuiltIn(sectionKey)}
            variant="ghost"
            className="px-0 text-[12.5px]"
            confirm={{ title: "Show the built-in text again?", body: "The live site stops using the edited version of this section and shows the original built-in text. The edited version stays in the history.", confirmLabel: "Revert", danger: true }}
          >
            Revert to built-in text
          </ActionButton>
        </div>
      ) : null}
    </div>
  );
}
