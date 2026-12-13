import "server-only";
import { unstable_rethrow } from "next/navigation";
import { AccessDeniedError } from "./auth";
import { DatabaseUnavailableError } from "./db";

/** What every admin action returns: shown to the user as a toast or inline errors. */
export type ActionResult<T = undefined> = { ok: true; message?: string; data?: T } | { ok: false; error: string; fields?: Record<string, string> };

export class ActionError extends Error {
  constructor(
    message: string,
    public fields?: Record<string, string>
  ) {
    super(message);
  }
}

/**
 * Runs an admin action: permission and validation problems become readable
 * messages; anything unexpected is logged and reported without details.
 * Redirects and not-found pass through.
 */
export async function guarded<T = undefined>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ActionError) return { ok: false, error: e.message, fields: e.fields };
    if (e instanceof AccessDeniedError) return { ok: false, error: e.message };
    if (e instanceof DatabaseUnavailableError) return { ok: false, error: "The database is not available. Nothing was saved." };
    const msg = (e as Error).message ?? "";
    if (/UNIQUE constraint failed: courses\.slug|UNIQUE constraint failed: course_modules|UNIQUE constraint failed: lessons/.test(msg)) return { ok: false, error: "That web address (slug) is already used. Choose another." };
    if (/UNIQUE constraint failed: users\.email/.test(msg)) return { ok: false, error: "Someone with this email address already exists." };
    if (/FOREIGN KEY constraint failed/.test(msg)) return { ok: false, error: "This is still in use elsewhere, so it cannot be removed. Archive it instead." };
    console.error("[admin action]", msg);
    return { ok: false, error: "Something went wrong. Nothing was saved. Try again." };
  }
}

export const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
export const optional = (fd: FormData, key: string) => str(fd, key) || null;
export const bool = (fd: FormData, key: string) => ["on", "true", "1"].includes(str(fd, key));
