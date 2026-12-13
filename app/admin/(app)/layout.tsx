import { requireStaffPage } from "@/lib/server/auth";
import { can, ROLE_LABELS } from "@/lib/auth/roles";
import { first } from "@/lib/server/db";
import { NAV } from "@/components/admin/nav";
import { Shell } from "@/components/admin/Shell";
import { adminSignOut } from "@/app/admin/actions/auth";

export const dynamic = "force-dynamic";

export default async function AdminAppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaffPage();
  const nav = NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(user.role, i.permission)) })).filter((g) => g.items.length);
  const badges: Record<string, number> = {};
  if (can(user.role, "enquiries.view")) badges["/admin/enquiries"] = (await first<{ n: number }>(`SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'`))?.n ?? 0;
  return (
    <Shell nav={nav} user={{ name: user.name, email: user.email, roleLabel: ROLE_LABELS[user.role] }} badges={badges} signOut={adminSignOut}>
      {children}
    </Shell>
  );
}
