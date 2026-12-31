"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeRole, inviteStaff, resendStaffInvite } from "@/app/admin/actions/team";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { ActionButton, ActionForm, CopyButton, SubmitButton, TextInput } from "./client";
import { useToast } from "./toast";
import { FieldRow, inputBase, inputCls } from "./ui";
import { cn } from "@/lib/cn";

const ROLE_HELP: Record<string, string> = {
  owner: "Everything, including team and data deletion.",
  admin: "Everything except managing owners.",
  editor: "Website content, translations and media.",
  instructor: "Only the courses assigned to them and their students.",
};

function DevLink({ url }: { url: string }) {
  return (
    <div className="mt-3 rounded-lg border border-warning/40 bg-warning/5 p-3 text-[13px]">
      <p className="font-medium">Local development: nothing was emailed.</p>
      <p className="mt-1 break-all font-mono text-[11.5px] text-fg-muted">{url}</p>
      <CopyButton text={url} label="Copy link" />
    </div>
  );
}

export function InviteStaffForm({ roles }: { roles: Role[] }) {
  const [url, setUrl] = useState<string | null>(null);
  return (
    <>
      <ActionForm action={inviteStaff} resetOnSuccess className="grid gap-4 md:grid-cols-[1fr_1fr_14rem_auto] md:items-end" onSuccess={(r) => setUrl(((r.ok ? r.data : undefined) as { devUrl?: string } | undefined)?.devUrl ?? null)}>
        <FieldRow label="Email address" htmlFor="email" required>
          <TextInput name="email" type="email" required autoComplete="off" />
        </FieldRow>
        <FieldRow label="Name" htmlFor="name">
          <TextInput name="name" autoComplete="off" />
        </FieldRow>
        <FieldRow label="Role" htmlFor="role">
          <select id="role" name="role" defaultValue="editor" className={cn(inputCls, "h-10")}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </FieldRow>
        <SubmitButton pendingLabel="Inviting...">Send invitation</SubmitButton>
      </ActionForm>
      <ul className="mt-3 grid gap-1 text-[12.5px] text-fg-subtle sm:grid-cols-2">
        {roles.map((r) => (
          <li key={r}>
            <span className="font-medium text-fg-muted">{ROLE_LABELS[r]}:</span> {ROLE_HELP[r]}
          </li>
        ))}
      </ul>
      {url ? <DevLink url={url} /> : null}
    </>
  );
}

export function RoleSelect({ id, role, roles }: { id: string; role: Role; roles: Role[] }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Role"
      value={role}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value as Role;
        if (!window.confirm(`Change the role to ${ROLE_LABELS[next]}?`)) return;
        start(async () => {
          const r = await changeRole(id, next);
          if (r.ok) {
            toast("success", r.message ?? "Saved.");
            router.refresh();
          } else toast("error", r.error);
        });
      }}
      className={cn(inputBase, "h-8 w-auto px-2 text-[13px]")}
    >
      {roles.map((r) => (
        <option key={r} value={r}>
          {ROLE_LABELS[r]}
        </option>
      ))}
    </select>
  );
}

export function ResendStaffInvite({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null>(null);
  return (
    <>
      <ActionButton action={() => resendStaffInvite(id)} variant="ghost" onDone={(r) => setUrl(((r.ok ? r.data : undefined) as { devUrl?: string } | undefined)?.devUrl ?? null)}>
        Resend invitation
      </ActionButton>
      {url ? <DevLink url={url} /> : null}
    </>
  );
}
