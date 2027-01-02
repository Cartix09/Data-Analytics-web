import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Cloudflare bindings and a small typed layer over D1. Every query is a
 * prepared statement with bound parameters: values are never spliced into
 * SQL text.
 */
export function cfEnv(): CloudflareEnv | null {
  try {
    return getCloudflareContext().env as CloudflareEnv;
  } catch {
    // Outside a request (static generation) or outside Cloudflare.
    return null;
  }
}

export class DatabaseUnavailableError extends Error {
  constructor() {
    super("The database is not available.");
    this.name = "DatabaseUnavailableError";
  }
}

export function hasDb(): boolean {
  return !!cfEnv()?.DB;
}

export function db(): D1Database {
  const env = cfEnv();
  if (!env?.DB) throw new DatabaseUnavailableError();
  return env.DB;
}

export type SqlValue = string | number | null;

export const stmt = (sql: string, ...params: SqlValue[]): D1PreparedStatement => db().prepare(sql).bind(...params);

export async function all<T>(sql: string, ...params: SqlValue[]): Promise<T[]> {
  return (await stmt(sql, ...params).all<T>()).results ?? [];
}

export async function first<T>(sql: string, ...params: SqlValue[]): Promise<T | null> {
  return (await stmt(sql, ...params).first<T>()) ?? null;
}

/**
 * Marks the public website as changed. The edge cache (worker/edge-cache.ts)
 * and the content cache (lib/cms/store.ts) are keyed on this number, so the
 * next visit renders fresh. Add it to every write that changes what a public
 * page shows: website content, courses, the bootcamp, and enrolments (the
 * bootcamp's places left count paid enrolments).
 */
export const bumpContentVersion = (): D1PreparedStatement => stmt(`UPDATE app_meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'content_version'`);

/** Runs a write and returns how many rows it changed. */
export async function run(sql: string, ...params: SqlValue[]): Promise<number> {
  return (await stmt(sql, ...params).run()).meta.changes ?? 0;
}

/** Several statements in one implicit transaction: all succeed or none apply. */
export async function batch(statements: D1PreparedStatement[]): Promise<D1Result[]> {
  if (!statements.length) return [];
  return db().batch(statements);
}

/**
 * SQL that reads only the title of a stored JSON content column, as
 * {"title": ...}. Lists and labels need nothing else, and a lesson's content
 * holds its whole written text in two languages.
 */
export const titleOnly = (col: string) => `CASE WHEN json_valid(${col}) THEN json_object('title', json_extract(${col}, '$.title')) ELSE '{}' END`;

/**
 * A LIKE pattern matching text that contains q, with %, _ and \ escaped
 * (use with ESCAPE '\\'). D1 refuses LIKE patterns over 50 bytes, so a long
 * search keeps its first characters (the results then include everything
 * that starts the same way) instead of failing the whole page.
 */
export function likeParam(q: string) {
  const enc = new TextEncoder();
  let body = "";
  for (const ch of q) {
    const next = body + (ch === "\\" || ch === "%" || ch === "_" ? `\\${ch}` : ch);
    if (enc.encode(next).length > 48) break;
    body = next;
  }
  return `%${body}%`;
}

/** Builds "?, ?, ?" for an IN list. */
export const placeholders = (n: number) => Array.from({ length: n }, () => "?").join(", ");

/** Waits for background work (emails, cleanup) after the response, where Cloudflare allows it. */
export function afterResponse(task: Promise<unknown>) {
  try {
    getCloudflareContext().ctx.waitUntil(task.catch((e) => console.error("[background]", (e as Error).message)));
  } catch {
    void task.catch((e) => console.error("[background]", (e as Error).message));
  }
}
