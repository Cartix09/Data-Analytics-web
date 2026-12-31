import "server-only";
import { run, stmt } from "./db";
import type { SessionUser } from "./auth";

export interface AuditEntry {
  action: string;
  entityType?: string;
  entityId?: string;
  summary: string;
  /** Extra context. Never secrets, tokens or file contents. */
  detail?: Record<string, unknown>;
}

const values = (actor: Pick<SessionUser, "id" | "email"> | null, e: AuditEntry) =>
  [Date.now(), actor?.id ?? null, actor?.email ?? null, e.action, e.entityType ?? null, e.entityId ?? null, e.summary.slice(0, 500), e.detail ? JSON.stringify(e.detail).slice(0, 4000) : null] as const;

const SQL = `INSERT INTO audit_log (at, actor_id, actor_email, action, entity_type, entity_id, summary, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

export async function audit(actor: Pick<SessionUser, "id" | "email"> | null, e: AuditEntry) {
  await run(SQL, ...values(actor, e));
}

/** The same entry as a statement, to commit atomically with the change it describes. */
export const auditStmt = (actor: Pick<SessionUser, "id" | "email"> | null, e: AuditEntry) => stmt(SQL, ...values(actor, e));
