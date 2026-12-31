"use server";

import { requirePermission } from "@/lib/server/auth";
import { batch, first, stmt } from "@/lib/server/db";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, guarded, type ActionResult } from "@/lib/server/actions";
import { sectionByKey, UI_TEXT_KEY } from "@/lib/cms/schema";
import { validateSection, type Issue } from "@/lib/cms/validate";
import { en as enDict } from "@/content/i18n/en";
import { placeholdersIn, textAt } from "@/lib/cms/ui-text";

/**
 * Website sections: drafts, publishing, revisions.
 * Publishing copies the draft to "published", keeps the previous published
 * version as a revision, and bumps content_version so every Worker shows the
 * change on the next request.
 */

type Entry = { key: string; draft: string | null; published: string | null; draft_updated_at: number | null; version: number };
const MAX_JSON = 300_000;

function parseData(json: string): Record<string, unknown> {
  if (json.length > MAX_JSON) throw new ActionError("This section is too large to save.");
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new ActionError("The changes could not be read. Reload the page and try again.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new ActionError("The changes could not be read.");
  return data as Record<string, unknown>;
}

function checkKey(key: string) {
  if (key !== UI_TEXT_KEY && !sectionByKey(key)) throw new ActionError("Unknown section.");
}

/** Interface text edits: only existing strings, placeholders kept, no long dashes. */
function validateUi(data: Record<string, unknown>): Issue[] {
  const issues: Issue[] = [];
  for (const lang of ["en", "az"] as const) {
    const edits = (data[lang] ?? {}) as Record<string, unknown>;
    if (typeof edits !== "object") continue;
    for (const [path, value] of Object.entries(edits)) {
      const base = textAt(enDict, path);
      if (typeof base !== "string" || typeof value !== "string") {
        issues.push({ path, label: path, message: "Unknown text." });
        continue;
      }
      if (value.trim() && placeholdersIn(value) !== placeholdersIn(base)) issues.push({ path: `${lang}:${path}`, label: path, message: `Keep the placeholders ${placeholdersIn(base) || "(none)"} exactly.` });
      if (/[–—]/.test(value)) issues.push({ path: `${lang}:${path}`, label: path, message: "Replace the long dash (— or –) with a comma, colon or full stop." });
      if (value.length > 2000) issues.push({ path: `${lang}:${path}`, label: path, message: "Too long." });
    }
  }
  return issues;
}

/** Saves the editor's state as the draft. `since` guards against overwriting someone else's newer draft. */
export async function saveDraft(key: string, json: string, since: number | null): Promise<ActionResult<{ savedAt: number }>> {
  return guarded(async () => {
    const user = await requirePermission("content.edit");
    checkKey(key);
    const data = parseData(json);
    if (key === UI_TEXT_KEY) {
      const issues = validateUi(data);
      if (issues.length) throw new ActionError(`${issues[0].label}: ${issues[0].message}`);
    }
    const current = await first<Entry>(`SELECT key, draft, published, draft_updated_at, version FROM content_entries WHERE key = ?`, key);
    if (current?.draft_updated_at && since !== null && current.draft_updated_at > since) {
      throw new ActionError("Someone else saved this section after you opened it. Reload to see their changes; your edits are still on screen.");
    }
    const now = Date.now();
    await batch([
      stmt(
        `INSERT INTO content_entries (key, draft, draft_updated_at, draft_updated_by) VALUES (?, ?, ?, ?)
         ON CONFLICT (key) DO UPDATE SET draft = excluded.draft, draft_updated_at = excluded.draft_updated_at, draft_updated_by = excluded.draft_updated_by`,
        key,
        JSON.stringify(data),
        now,
        user.id
      ),
      auditStmt(user, { action: "content.draft_saved", entityType: "content", entityId: key, summary: `Saved a draft of "${sectionByKey(key)?.title ?? "Interface text"}"` }),
    ]);
    return { ok: true, message: "Draft saved. It is not live until you publish.", data: { savedAt: now } };
  });
}

/** Publishes the given state (saving it as the draft first). Blocked by validation errors. */
export async function publishSection(key: string, json: string, since: number | null): Promise<ActionResult<{ errors?: Issue[]; savedAt: number }>> {
  return guarded(async () => {
    const user = await requirePermission("content.publish");
    checkKey(key);
    const data = parseData(json);
    const def = sectionByKey(key);
    const issues = def ? validateSection(def, data).errors : validateUi(data);
    if (issues.length) return { ok: false, error: `Not published: ${issues.length} ${issues.length === 1 ? "problem needs" : "problems need"} fixing first.`, fields: Object.fromEntries(issues.map((i) => [i.path, i.message])) };
    const current = await first<Entry>(`SELECT key, draft, published, draft_updated_at, version FROM content_entries WHERE key = ?`, key);
    if (current?.draft_updated_at && since !== null && current.draft_updated_at > since) {
      throw new ActionError("Someone else saved this section after you opened it. Reload to see their changes before publishing.");
    }
    const now = Date.now();
    const body = JSON.stringify(data);
    await batch([
      stmt(
        `INSERT INTO content_entries (key, draft, published, draft_updated_at, draft_updated_by, published_at, published_by, version) VALUES (?1, ?2, ?2, ?3, ?4, ?3, ?4, 1)
         ON CONFLICT (key) DO UPDATE SET draft = ?2, published = ?2, draft_updated_at = ?3, draft_updated_by = ?4, published_at = ?3, published_by = ?4, version = version + 1`,
        key,
        body,
        now,
        user.id
      ),
      stmt(`INSERT INTO content_revisions (key, data, published_at, published_by) VALUES (?, ?, ?, ?)`, key, body, now, user.id),
      stmt(`UPDATE app_meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'content_version'`),
      auditStmt(user, { action: "content.published", entityType: "content", entityId: key, summary: `Published "${def?.title ?? "Interface text"}"` }),
    ]);
    return { ok: true, message: "Published. The live site shows it now.", data: { savedAt: now } };
  });
}

/** Throws the draft away: the editor returns to what is live. */
export async function discardDraft(key: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("content.edit");
    checkKey(key);
    await batch([
      stmt(`UPDATE content_entries SET draft = published, draft_updated_at = ?, draft_updated_by = ? WHERE key = ?`, Date.now(), user.id, key),
      auditStmt(user, { action: "content.draft_discarded", entityType: "content", entityId: key, summary: `Discarded unpublished changes to "${sectionByKey(key)?.title ?? "Interface text"}"` }),
    ]);
    return { ok: true, message: "Unpublished changes discarded." };
  });
}

/** Loads an earlier published version into the draft (it is not live until published). */
export async function restoreRevision(key: string, revisionId: number): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("content.edit");
    checkKey(key);
    const rev = await first<{ data: string; published_at: number }>(`SELECT data, published_at FROM content_revisions WHERE id = ? AND key = ?`, revisionId, key);
    if (!rev) throw new ActionError("That version no longer exists.");
    await batch([
      stmt(`UPDATE content_entries SET draft = ?, draft_updated_at = ?, draft_updated_by = ? WHERE key = ?`, rev.data, Date.now(), user.id, key),
      auditStmt(user, { action: "content.revision_restored", entityType: "content", entityId: key, summary: `Loaded the version from ${new Date(rev.published_at).toISOString().slice(0, 16).replace("T", " ")} into the draft` }),
    ]);
    return { ok: true, message: "That version is now the draft. Review it, then publish." };
  });
}

/** Takes the section off the database: the site shows its built-in text again. */
export async function revertToBuiltIn(key: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("content.publish");
    checkKey(key);
    const current = await first<Entry>(`SELECT key, draft, published, draft_updated_at, version FROM content_entries WHERE key = ?`, key);
    const now = Date.now();
    await batch([
      ...(current?.published ? [stmt(`INSERT INTO content_revisions (key, data, published_at, published_by) VALUES (?, ?, ?, ?)`, key, current.published, now, user.id)] : []),
      stmt(`UPDATE content_entries SET published = NULL, draft = NULL, published_at = ?, published_by = ?, draft_updated_at = ?, version = version + 1 WHERE key = ?`, now, user.id, now, key),
      stmt(`UPDATE app_meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'content_version'`),
      auditStmt(user, { action: "content.reverted", entityType: "content", entityId: key, summary: `Reverted "${sectionByKey(key)?.title ?? "Interface text"}" to the built-in text` }),
    ]);
    return { ok: true, message: "The site shows the built-in text for this section again. The previous version is kept in the history." };
  });
}
