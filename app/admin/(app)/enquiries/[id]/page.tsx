import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Mail, RefreshCw } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { ENQUIRY_STATUSES, KIND_LABELS, STATUS_LABELS, enquiryActivity, enquiryAssignees, getEnquiry, type EnquiryDetails } from "@/lib/server/enquiries";
import { addEnquiryNote, deleteEnquiry, retryNotification } from "@/app/admin/actions/enquiries";
import { AssignSelect, StatusSelect } from "@/components/admin/enquiries/EnquiryControls";
import { ActionButton, ActionForm, SubmitButton } from "@/components/admin/client";
import { Badge, Card, LinkButton, PageHeader, fmtDate, inputCls, statusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Enquiry" };

const NOTIFY: Record<string, string> = { sent: "Team notified by email", failed: "Team email failed", pending: "Team email pending", not_configured: "No team inbox configured" };

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaffPage("enquiries.view");
  const { id } = await params;
  const e = await getEnquiry(id);
  if (!e) notFound();
  // Course applications are managed on their own page.
  if (e.kind === "application" || e.kind === "waitlist") redirect(`/admin/applications/${id}`);
  const [activity, assignees] = await Promise.all([enquiryActivity(id), enquiryAssignees()]);
  const manage = can(user.role, "enquiries.manage");
  let details: EnquiryDetails | null = null;
  try {
    details = JSON.parse(e.details || "null");
  } catch {}
  const rows = (details?.rows ?? []).filter(([, v]) => v);
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/admin/enquiries", label: "Enquiries" }]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {e.name || e.email || e.ref}
            <Badge tone={statusTone(e.status)}>{STATUS_LABELS[e.status]}</Badge>
          </span>
        }
        description={`${KIND_LABELS[e.kind] ?? e.kind} · ${e.ref} · received ${fmtDate(e.created_at, true)}`}
        actions={
          e.email ? (
            <LinkButton href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${details?.subject ?? "Your enquiry"} (${e.ref})`)}`} variant="primary" size="sm">
              <Mail className="h-3.5 w-3.5" aria-hidden /> Reply by email
            </LinkButton>
          ) : null
        }
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card title="Details">
            <dl className="grid gap-x-6 gap-y-3 text-[14px] sm:grid-cols-[11rem_1fr]">
              {e.name ? (
                <>
                  <dt className="text-fg-muted">Name</dt>
                  <dd>{e.name}</dd>
                </>
              ) : null}
              {e.email ? (
                <>
                  <dt className="text-fg-muted">Email</dt>
                  <dd>
                    <a href={`mailto:${e.email}`} className="text-accent-ink hover:underline">
                      {e.email}
                    </a>
                  </dd>
                </>
              ) : null}
              {rows
                .filter(([k]) => !/^(name|email|e-mail)$/i.test(k))
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-fg-muted">{k}</dt>
                    <dd className="whitespace-pre-wrap break-words">{v}</dd>
                  </div>
                ))}
              {!rows.length
                ? (
                    [
                      ["Company", e.company],
                      ["Position", e.position],
                      ["Service", e.service],
                      ["Company size", e.size],
                      ["Timeline", e.timeline],
                      ["Tools", e.tools],
                    ] as const
                  )
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <div key={k} className="contents">
                        <dt className="text-fg-muted">{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))
                : null}
              <dt className="text-fg-muted">Language</dt>
              <dd>{e.locale === "az" ? "Azerbaijani" : "English"}</dd>
              {e.page ? (
                <>
                  <dt className="text-fg-muted">Sent from</dt>
                  <dd className="break-all text-fg-muted">{e.page}</dd>
                </>
              ) : null}
            </dl>
            {(details?.blocks ?? []).map((b, i) => (
              <div key={i} className="mt-5 border-t border-line pt-4">
                <p className="mb-1.5 text-[13px] font-medium text-fg-muted">{b.title}</p>
                <p className="whitespace-pre-wrap break-words text-[14.5px] leading-relaxed">{b.body}</p>
              </div>
            ))}
            {!details?.blocks?.length && e.message ? (
              <div className="mt-5 border-t border-line pt-4">
                <p className="mb-1.5 text-[13px] font-medium text-fg-muted">Message</p>
                <p className="whitespace-pre-wrap break-words text-[14.5px] leading-relaxed">{e.message}</p>
              </div>
            ) : null}
          </Card>

          <Card title="Activity">
            {manage ? (
              <ActionForm action={addEnquiryNote.bind(null, id)} resetOnSuccess guard={false} className="mb-5 space-y-2">
                <label htmlFor="note" className="sr-only">
                  Add a note
                </label>
                <textarea id="note" name="body" rows={3} maxLength={4000} placeholder="Add an internal note: a call, a proposal sent, next steps" className={inputCls} />
                <SubmitButton size="sm" variant="secondary" pendingLabel="Adding...">
                  Add note
                </SubmitButton>
              </ActionForm>
            ) : null}
            <ol className="space-y-3 border-l border-line pl-4">
              {activity.map((a) => (
                <li key={a.id} className="text-[13.5px]">
                  <p className="text-[12px] text-fg-subtle">
                    {fmtDate(a.at, true)}
                    {a.actor_name || a.actor_email ? ` · ${a.actor_name || a.actor_email}` : ""}
                  </p>
                  <p className={a.kind === "note" ? "mt-0.5 whitespace-pre-wrap rounded-md bg-paper/60 p-2.5" : "mt-0.5 text-fg-muted"}>{a.body}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <aside className="space-y-6">
          <Card>
            <div className="space-y-4">
              {manage ? (
                <>
                  <StatusSelect id={id} status={e.status} options={ENQUIRY_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
                  <AssignSelect id={id} assigned={e.assigned_to} options={assignees} />
                </>
              ) : (
                <p className="text-[14px]">Assigned to {e.assignee ?? "nobody"}</p>
              )}
            </div>
          </Card>
          <Card title="Notification">
            <p className="text-[14px]">
              <Badge tone={statusTone(e.notify_status)}>{NOTIFY[e.notify_status] ?? e.notify_status}</Badge>
            </p>
            {e.notify_error ? <p className="mt-2 text-[13px] text-fg-muted">{e.notify_error}</p> : null}
            <p className="mt-2 text-[12.5px] text-fg-subtle">Attempts: {e.notify_attempts}. The enquiry is stored either way.</p>
            {manage && e.notify_status !== "sent" ? (
              <div className="mt-3">
                <ActionButton action={retryNotification.bind(null, id)}>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Send notification again
                </ActionButton>
              </div>
            ) : null}
          </Card>
          {can(user.role, "data.delete") ? (
            <Card title="Delete">
              <p className="mb-3 text-[13px] text-fg-muted">Permanently deletes this enquiry and the personal data in it, for example when the person asks to be forgotten.</p>
              <ActionButton action={deleteEnquiry.bind(null, id)} variant="danger" confirm={{ title: "Delete this enquiry permanently?", body: "The enquiry, its notes and the contact details are deleted. This cannot be undone.", confirmLabel: "Delete permanently", danger: true }}>
                Delete enquiry
              </ActionButton>
            </Card>
          ) : null}
        </aside>
      </div>
    </>
  );
}
