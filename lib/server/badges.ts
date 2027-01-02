import "server-only";
import { batch, stmt } from "./db";
import { NEW_ENQUIRIES_SQL } from "./enquiries";
import { NEW_APPLICATIONS_SQL, NEW_BOOTCAMP_APPLICATIONS_SQL } from "./applications";

/**
 * The counts beside the admin menu, in one database round trip (they used
 * to be four or five separate queries before every admin page).
 */
export async function adminBadges(opts: { enquiries: boolean; drive: boolean }): Promise<Record<string, number>> {
  const keys: string[] = [];
  const statements: D1PreparedStatement[] = [];
  if (opts.enquiries) {
    keys.push("/admin/enquiries", "/admin/applications", "/admin/bootcamp");
    statements.push(stmt(NEW_ENQUIRIES_SQL), stmt(NEW_APPLICATIONS_SQL), stmt(NEW_BOOTCAMP_APPLICATIONS_SQL));
  }
  if (opts.drive) {
    keys.push("/admin/drive");
    statements.push(stmt(`SELECT COUNT(*) AS n FROM drive_grants WHERE state IN ('pending', 'revoke_pending')`));
  }
  const results = await batch(statements);
  const badges: Record<string, number> = {};
  keys.forEach((k, i) => (badges[k] = Number((results[i]?.results?.[0] as { n?: number } | undefined)?.n ?? 0)));
  return badges;
}
