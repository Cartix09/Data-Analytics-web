import { requireStaffPage } from "@/lib/server/auth";
import { can, ROLE_LABELS } from "@/lib/auth/roles";
import { adminBadges } from "@/lib/server/badges";
import { syncDriveAccessIfStale } from "@/lib/server/drive";
import { afterResponse } from "@/lib/server/db";
import { NAV } from "@/components/admin/nav";
import { Shell } from "@/components/admin/Shell";
import { adminSignOut } from "@/app/admin/actions/auth";

export const dynamic = "force-dynamic";

export default async function AdminAppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaffPage();
  const nav = NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(user.role, i.permission)) })).filter((g) => g.items.length);
  const drive = can(user.role, "students.manage");
  const badges = await adminBadges({ enquiries: can(user.role, "enquiries.view"), drive });
  // Expiry dates end access without anyone saving: re-check Drive sharing every few minutes of
  // admin use, after the page is sent (the Video sharing page checks before it renders).
  if (drive) afterResponse(syncDriveAccessIfStale().catch((e) => console.error("Drive access sync failed", e)));
  return (
    <Shell nav={nav} user={{ name: user.name, email: user.email, roleLabel: ROLE_LABELS[user.role] }} badges={badges} signOut={adminSignOut}>
      {children}
    </Shell>
  );
}
