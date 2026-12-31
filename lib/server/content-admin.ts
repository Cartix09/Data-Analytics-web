import "server-only";
import { all, first } from "./db";
import { SECTIONS, sectionByKey } from "@/lib/cms/schema";
import { validateSection } from "@/lib/cms/validate";
import { buildEntries } from "@/lib/cms/seed";
import { builtInBootcampEntries } from "@/lib/bootcamp/cms";

export interface EntryState {
  key: string;
  draft: Record<string, unknown> | null;
  published: Record<string, unknown> | null;
  draftUpdatedAt: number | null;
  publishedAt: number | null;
  publishedBy: string | null;
  hasChanges: boolean;
}

const parse = (s: string | null) => {
  if (!s) return null;
  try {
    return JSON.parse(s) as Record<string, unknown>;
  } catch {
    return null;
  }
};

export async function entryState(key: string): Promise<EntryState> {
  const row = await first<{ draft: string | null; published: string | null; draft_updated_at: number | null; published_at: number | null; publisher: string | null }>(
    `SELECT e.draft, e.published, e.draft_updated_at, e.published_at, COALESCE(u.name, u.email) AS publisher FROM content_entries e LEFT JOIN users u ON u.id = e.published_by WHERE e.key = ?`,
    key
  );
  const draft = parse(row?.draft ?? null);
  const published = parse(row?.published ?? null);
  return {
    key,
    draft,
    published,
    draftUpdatedAt: row?.draft_updated_at ?? null,
    publishedAt: row?.published_at ?? null,
    publishedBy: row?.publisher ?? null,
    hasChanges: (row?.draft ?? null) !== (row?.published ?? null) && !!row?.draft,
  };
}

/** What the editor starts from: the draft, else what is live, else the built-in text. */
export function editorStart(state: EntryState): { data: Record<string, unknown>; source: "draft" | "published" | "built-in" } {
  if (state.draft) return { data: state.draft, source: state.hasChanges ? "draft" : "published" };
  if (state.published) return { data: state.published, source: "published" };
  const builtIn = (buildEntries() as Record<string, Record<string, unknown> | undefined>)[state.key] ?? builtInBootcampEntries()[state.key];
  return { data: builtIn ?? {}, source: "built-in" };
}

export async function sectionOverview() {
  const rows = await all<{ key: string; draft: string | null; published: string | null; published_at: number | null; draft_updated_at: number | null }>(
    `SELECT key, draft, published, published_at, draft_updated_at FROM content_entries`
  );
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const builtIn = buildEntries() as Record<string, Record<string, unknown> | undefined>;
  return SECTIONS.map((def) => {
    const r = byKey.get(def.key);
    const data = parse(r?.draft ?? null) ?? parse(r?.published ?? null) ?? builtIn[def.key] ?? {};
    const check = validateSection(def, data);
    return {
      def,
      state: !r?.published ? ("built-in" as const) : r.draft && r.draft !== r.published ? ("changes" as const) : ("published" as const),
      publishedAt: r?.published_at ?? null,
      draftUpdatedAt: r?.draft_updated_at ?? null,
      translation: check.translatable ? Math.round((check.translated / check.translatable) * 100) : 100,
      missingAz: check.missingAz.length,
      errors: check.errors.length,
    };
  });
}

export async function contentRevisions(key: string) {
  return all<{ id: number; published_at: number; name: string | null; email: string | null }>(
    `SELECT r.id, r.published_at, u.name, u.email FROM content_revisions r LEFT JOIN users u ON u.id = r.published_by WHERE r.key = ? ORDER BY r.id DESC LIMIT 25`,
    key
  );
}

export { sectionByKey };

export async function publicImages() {
  return all<{ id: string; storage_key: string; filename: string; width: number | null; height: number | null; alt_en: string | null; alt_az: string | null }>(
    `SELECT id, storage_key, filename, width, height, alt_en, alt_az FROM media WHERE bucket = 'public' AND kind = 'image' AND status = 'ready' ORDER BY created_at DESC LIMIT 500`
  );
}
