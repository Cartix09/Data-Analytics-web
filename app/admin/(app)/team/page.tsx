import type { Metadata } from "next";
import { activeSessions, requireStaffPage } from "@/lib/server/auth";
import { canManageRole, ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { all } from "@/lib/server/db";
import { setStaffStatus, signOutStaff, updateOwnName } from "@/app/admin/actions/team";
import { InviteStaffForm, ResendStaffInvite, RoleSelect } from "@/components/admin/TeamForms";
import { ActionButton, ActionForm, SubmitButton, TextInput } from "@/components/admin/client";
import { Badge, Card, FieldRow, PageHeader, Table, Td, Th, relTime, statusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Team" };

const ALL: Role[] = ["owner", "admin", "editor", "instructor"];

export default async function TeamPage() {
  const user = await requireStaffPage("team.manage");
  const [staff, sessions] = await Promise.all([
    all<{ id: string; email: string; name: string; role: Role; status: string; last_login_at: number | null; created_at: number; courses: number }>(
      `SELECT u.id, u.email, u.name, u.role, u.status, u.last_login_at, u.created_at, (SELECT COUNT(*) FROM courses c WHERE c.instructor_id = u.id) AS courses FROM users u WHERE u.role <> 'student' ORDER BY CASE u.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'editor' THEN 2 ELSE 3 END, u.name, u.email`
    ),
    activeSessions(user.id),
  ]);
  const grantable = ALL.filter((r) => canManageRole(user.role, r));
  return (
    <>
      <PageHeader title="Team" description="People who can sign in to this admin panel. Everyone signs in with a one-time email link; there are no passwords to leak." />
      <Card title="Invite a team member" className="mb-6">
        <InviteStaffForm roles={grantable} />
      </Card>
      <Card padded={false} className="mb-6">
        <Table>
          <thead>
            <tr>
              <Th>Person</Th>
              <Th>Role</Th>
              <Th>Status</Th>
              <Th>Last sign-in</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => {
              const me = s.id === user.id;
              const manageable = !me && canManageRole(user.role, s.role);
              return (
                <tr key={s.id}>
                  <Td>
                    <span className="font-medium">{s.name || s.email}</span>
                    {me ? <span className="ml-2 text-[12px] text-fg-subtle">(you)</span> : null}
                    <span className="block text-[12.5px] text-fg-subtle">
                      {s.name ? s.email : ""}
                      {s.role === "instructor" ? `${s.name ? " · " : ""}${s.courses} ${s.courses === 1 ? "course" : "courses"}` : ""}
                    </span>
                  </Td>
                  <Td>{manageable ? <RoleSelect id={s.id} role={s.role} roles={grantable} /> : ROLE_LABELS[s.role]}</Td>
                  <Td>
                    <Badge tone={statusTone(s.status)}>{s.status === "invited" ? "Invited" : s.status === "suspended" ? "Suspended" : "Active"}</Badge>
                  </Td>
                  <Td className="text-fg-muted">{s.last_login_at ? relTime(s.last_login_at) : "Never"}</Td>
                  <Td className="whitespace-nowrap text-right">
                    {manageable ? (
                      <span className="inline-flex flex-wrap justify-end gap-1">
                        {s.status === "invited" ? <ResendStaffInvite id={s.id} /> : null}
                        {s.status !== "suspended" ? (
                          <>
                            <ActionButton action={signOutStaff.bind(null, s.id)} variant="ghost" confirm={{ title: `Sign ${s.name || s.email} out everywhere?`, body: "They can sign in again with a new email link.", confirmLabel: "Sign out" }}>
                              Sign out
                            </ActionButton>
                            <ActionButton action={setStaffStatus.bind(null, s.id, "suspended")} variant="ghost" confirm={{ title: `Suspend ${s.name || s.email}?`, body: "They are signed out immediately and cannot sign in until restored. Their past work stays.", confirmLabel: "Suspend", danger: true }}>
                              Suspend
                            </ActionButton>
                          </>
                        ) : (
                          <ActionButton action={setStaffStatus.bind(null, s.id, "active")} variant="ghost">
                            Restore
                          </ActionButton>
                        )}
                      </span>
                    ) : null}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Your account">
          <ActionForm action={updateOwnName} className="space-y-3">
            <FieldRow label="Your name" htmlFor="name" help={`Signed in as ${user.email} (${ROLE_LABELS[user.role]}).`}>
              <TextInput name="name" defaultValue={user.name} />
            </FieldRow>
            <SubmitButton size="sm">Save</SubmitButton>
          </ActionForm>
        </Card>
        <Card title="Your signed-in devices">
          <ul className="mb-3 space-y-2 text-[13px]">
            {sessions.map((x, i) => (
              <li key={i}>
                <span className="block truncate">{x.user_agent?.slice(0, 90) ?? "Unknown device"}</span>
                <span className="text-fg-subtle">Active {relTime(x.last_seen_at)}</span>
              </li>
            ))}
          </ul>
          <ActionButton action={signOutStaff.bind(null, user.id)} confirm={{ title: "Sign out of every device?", body: "Including this one. You will need a new email link to sign in.", confirmLabel: "Sign out everywhere", danger: true }}>
            Sign out everywhere
          </ActionButton>
        </Card>
      </div>
    </>
  );
}
