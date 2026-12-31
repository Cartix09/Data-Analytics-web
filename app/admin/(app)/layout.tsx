import { requireStaffPage } from "@/lib/server/auth";
import { can, ROLE_LABELS } from "@/lib/auth/roles";
import { countNewEnquiries } from "@/lib/server/enquiries";
import { countNewApplications, countNewBootcampApplications } from "@/lib/server/applications";
import { driveCounts, syncDriveAccessIfStale } from "@/lib/server/drive";
import { NAV } from "@/components/admin/nav";
import { Shell } from "@/components/admin/Shell";
import { adminSignOut } from "@/app/admin/actions/auth";

export const dynamic = "force-dynamic";

export default async function AdminAppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaffPage();
  const nav = NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(user.role, i.permission)) })).filter((g) => g.items.length);
  const badges: Record<string, number> = {};
  if (can(user.role, "enquiries.view")) {
    [badges["/admin/enquiries"], badges["/admin/applications"], badges["/admin/bootcamp"]] = await Promise.all([countNewEnquiries(), countNewApplications(), countNewBootcampApplications()]);
  }
  if (can(user.role, "students.manage")) {
    // Expiry dates end access without anyone saving: re-check Drive sharing every few minutes of admin use.
    await syncDriveAccessIfStale().catch((e) => console.error("Drive access sync failed", e));
    const d = await driveCounts();
    badges["/admin/drive"] = d.pending + d.revoke;
  }
  return (
    <Shell nav={nav} user={{ name: user.name, email: user.email, roleLabel: ROLE_LABELS[user.role] }} badges={badges} signOut={adminSignOut}>
      {children}
    </Shell>
  );
}
