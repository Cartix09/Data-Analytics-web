import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { notFound } from "next/navigation";
import { Download, ExternalLink } from "lucide-react";
import { activeSessions, requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { enrollableCourses, getStudent, recentProgress, studentEnrollments, studentNotes, studentPayments } from "@/lib/server/students-admin";
import { enTitle } from "@/lib/server/courses-admin";
import { addNote, deleteNote, deleteStudent, setEnrollmentStatus, setPaymentStatus, setStudentStatus, signOutStudent, updateStudent } from "@/app/admin/actions/students";
import { EnrollForm, EnrollmentForm, ResendInvite } from "@/components/admin/students/StudentForms";
import { PaymentForm } from "@/components/admin/students/PaymentForm";
import { ActionButton, ActionForm, SubmitButton, TextInput } from "@/components/admin/client";
import { Badge, Card, FieldRow, LinkButton, PageHeader, fmtDate, fmtMoney, inputCls, relTime, statusTone } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { studentGrants } from "@/lib/server/drive";
import { approveGoogleEmail, declineGoogleEmail, setGoogleEmail } from "@/app/admin/actions/drive";
import { driveViewUrl } from "@/lib/video";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Student" };
}

const PAY_LABEL: Record<string, string> = { paid: "Paid", pending: "Payment pending", complimentary: "Complimentary", not_recorded: "Payment not recorded" };

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaffPage("students.view");
  const { id } = await params;
  const s = await getStudent(user, id);
  if (!s) notFound();
  const manage = can(user.role, "students.manage");
  const access = can(user.role, "access.manage");
  const payView = can(user.role, "payments.view");
  const [enrollments, courses, notes, progress, payments, sessions] = await Promise.all([
    studentEnrollments(user, id),
    access ? enrollableCourses(user) : Promise.resolve([]),
    manage ? studentNotes(id) : Promise.resolve([]),
    recentProgress(id),
    payView ? studentPayments(id) : Promise.resolve([]),
    manage ? activeSessions(id) : Promise.resolve([]),
  ]);
  const grants = manage ? await studentGrants(id) : [];
  const enrolledIds = new Set(enrollments.map((e) => e.course_id));
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/admin/students", label: "Students" }]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {s.name || s.email}
            <Badge tone={statusTone(s.status)}>{s.status === "invited" ? "Invited" : s.status === "suspended" ? "Suspended" : "Active"}</Badge>
          </span>
        }
        description={
          <>
            {s.email} · added {fmtDate(s.created_at)} · {s.last_login_at ? `last signed in ${relTime(s.last_login_at)}` : "has not signed in yet"}
          </>
        }
        actions={
          manage ? (
            <>
              {s.status !== "suspended" ? <ResendInvite id={id} /> : null}
              {can(user.role, "data.export") ? (
                <LinkButton href={`/api/admin/students/${id}/export`} size="sm">
                  <Download className="h-3.5 w-3.5" aria-hidden /> Export data
                </LinkButton>
              ) : null}
              {s.status === "suspended" ? (
                <ActionButton action={setStudentStatus.bind(null, id, "active")}>Restore account</ActionButton>
              ) : (
                <ActionButton action={setStudentStatus.bind(null, id, "suspended")} variant="danger" confirm={{ title: "Suspend this student?", body: "They are signed out everywhere and cannot sign in or open any course until you restore the account. Enrollments, progress and payments are kept.", confirmLabel: "Suspend", danger: true }}>
                  Suspend
                </ActionButton>
              )}
            </>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <Card title="Enrollments and access" description="Students can open only the published modules you tick here (or every module with full access), and only while the enrollment is active and not expired. Payments never change access by themselves.">
            {enrollments.length ? (
              <div className="space-y-5">
                {enrollments.map((e) => {
                  const expired = !!e.expires_on && e.expires_on < today;
                  return (
                    <section key={e.id} className={cn("rounded-lg border p-4 sm:p-5", e.status === "active" && !expired ? "border-line" : "border-dashed border-line-strong bg-paper/40")}>
                      <header className="mb-4 flex flex-wrap items-center gap-2">
                        <h3 className="mr-auto text-[15px] font-semibold">
                          {e.course_title}
                          {e.course_status !== "published" ? <span className="ml-2 text-[12.5px] font-normal text-fg-subtle">(course is {e.course_status}: students cannot open it)</span> : null}
                        </h3>
                        <Badge tone={statusTone(e.status)}>{e.status === "active" ? "Active" : e.status === "suspended" ? "Paused" : "Revoked"}</Badge>
                        {expired ? <Badge tone="danger">Expired {e.expires_on}</Badge> : null}
                        <Badge tone={statusTone(e.payment_status)}>{PAY_LABEL[e.payment_status] ?? e.payment_status}</Badge>
                      </header>
                      <p className="mb-4 text-[13px] text-fg-muted">
                        Progress: {e.progress.completed} of {e.progress.total} lessons completed in the modules they can open.
                      </p>
                      <EnrollmentForm id={e.id} fullAccess={e.full_access} expiresOn={e.expires_on} paymentStatus={e.payment_status} modules={e.modules} disabled={!access} />
                      {access ? (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                          {e.status === "active" ? (
                            <>
                              <ActionButton action={setEnrollmentStatus.bind(null, e.id, "suspended")} confirm={{ title: "Pause access to this course?", body: "They cannot open the course until you restore it. Module choices and progress are kept.", confirmLabel: "Pause access" }}>
                                Pause access
                              </ActionButton>
                              <ActionButton action={setEnrollmentStatus.bind(null, e.id, "revoked")} variant="danger" confirm={{ title: "Revoke access to this course?", body: "They lose access immediately. The record and their progress are kept, so you can restore it later.", confirmLabel: "Revoke access", danger: true }}>
                                Revoke access
                              </ActionButton>
                            </>
                          ) : (
                            <ActionButton action={setEnrollmentStatus.bind(null, e.id, "active")} variant="primary">
                              Restore access
                            </ActionButton>
                          )}
                          <Link href={`/learn/${e.course_slug}`} target="_blank" className="ml-auto inline-flex items-center gap-1 text-[13px] text-fg-muted hover:text-fg">
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Course in the portal
                          </Link>
                        </div>
                      ) : null}
                      {e.events.length ? (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-[13px] text-fg-muted">Access history ({e.events.length})</summary>
                          <ol className="mt-2 space-y-1.5 border-l border-line pl-4 text-[13px]">
                            {e.events.map((ev, i) => (
                              <li key={i}>
                                <span className="text-fg-subtle">{fmtDate(ev.at, true)}</span> {ev.summary}
                                {ev.actor ? <span className="text-fg-subtle"> · {ev.actor}</span> : null}
                              </li>
                            ))}
                          </ol>
                        </details>
                      ) : null}
                    </section>
                  );
                })}
              </div>
            ) : (
              <p className="text-[14px] text-fg-muted">Not enrolled in any course yet.</p>
            )}
            {access && courses.some((c) => !enrolledIds.has(c.value)) ? (
              <div className="mt-6 border-t border-line pt-5">
                <h3 className="mb-3 text-[14px] font-semibold">Enroll in a course</h3>
                <EnrollForm userId={id} courses={courses.filter((c) => !enrolledIds.has(c.value))} />
              </div>
            ) : null}
          </Card>

          {payView ? (
            <Card title="Payments" description="Manual records of what was paid. Recording a payment does not grant access.">
              {payments.length ? (
                <ul className="mb-5 divide-y divide-line rounded-lg border border-line">
                  {payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-[14px]">
                      <span className="tabular font-semibold">{fmtMoney(p.amount_minor, p.currency)}</span>
                      <span className="text-fg-muted">
                        {p.paid_on}
                        {p.course ? ` · ${p.course}` : ""}
                        {p.method ? ` · ${p.method}` : ""}
                        {p.reference ? ` · ref ${p.reference}` : ""}
                      </span>
                      <Badge tone={statusTone(p.status)} className="ml-auto">
                        {p.status === "received" ? "Received" : p.status === "pending" ? "Pending" : "Refunded"}
                      </Badge>
                      {can(user.role, "payments.manage") && p.status !== "refunded" ? (
                        <ActionButton action={setPaymentStatus.bind(null, p.id, p.status === "pending" ? "received" : "refunded")} variant="ghost" confirm={p.status === "received" ? { title: "Mark this payment as refunded?", body: "Access does not change. Revoke or pause the enrollment separately if needed.", confirmLabel: "Mark refunded" } : undefined}>
                          {p.status === "pending" ? "Mark received" : "Mark refunded"}
                        </ActionButton>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mb-5 text-[14px] text-fg-muted">No payments recorded.</p>
              )}
              {can(user.role, "payments.manage") ? <PaymentForm userId={id} courses={enrollments.map((e) => ({ value: e.course_id, label: e.course_title }))} /> : null}
            </Card>
          ) : null}

          <Card title="Recent learning activity">
            {progress.length ? (
              <ul className="space-y-2 text-[14px]">
                {progress.map((p) => (
                  <li key={p.lesson_id} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-medium">{enTitle(p.content)}</span>
                    <span className="text-[12.5px] text-fg-subtle">
                      {enTitle(p.course)} · {enTitle(p.module)}
                    </span>
                    <span className="ml-auto text-[12.5px] text-fg-muted">{p.completed_at ? `Completed ${relTime(p.completed_at)}` : `Opened ${relTime(p.updated_at)}`}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-fg-muted">No lessons opened yet.</p>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          {manage ? (
            <Card title="Profile">
              <ActionForm action={updateStudent.bind(null, id)} className="space-y-4">
                <FieldRow label="Email address" htmlFor="email" required>
                  <TextInput name="email" type="email" defaultValue={s.email} required />
                </FieldRow>
                <FieldRow label="Full name" htmlFor="name">
                  <TextInput name="name" defaultValue={s.name} />
                </FieldRow>
                <FieldRow label="Company" htmlFor="company">
                  <TextInput name="company" defaultValue={s.company ?? ""} />
                </FieldRow>
                <FieldRow label="Phone" htmlFor="phone">
                  <TextInput name="phone" defaultValue={s.phone ?? ""} />
                </FieldRow>
                <FieldRow label="Language" htmlFor="locale">
                  <select id="locale" name="locale" defaultValue={s.locale} className={cn(inputCls, "h-10")}>
                    <option value="en">English</option>
                    <option value="az">Azerbaijani</option>
                  </select>
                </FieldRow>
                <SubmitButton size="sm">Save profile</SubmitButton>
              </ActionForm>
            </Card>
          ) : null}

          {manage ? (
            <Card title="Google account for course videos" description="Drive videos are shared with this Google account. Students who sign in with a different email can give their Google account in the portal; you confirm it here.">
              {s.google_email_requested ? (
                <div className="mb-4 rounded-md border border-accent/30 bg-accent-wash px-3 py-2.5 text-[13px]">
                  <p>
                    Asked to use <span className="font-medium">{s.google_email_requested}</span>.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <ActionButton action={approveGoogleEmail.bind(null, id)} variant="primary">
                      Approve
                    </ActionButton>
                    <ActionButton action={declineGoogleEmail.bind(null, id)} variant="ghost">
                      Decline
                    </ActionButton>
                  </div>
                </div>
              ) : null}
              <ActionForm action={setGoogleEmail.bind(null, id)} className="space-y-3">
                <FieldRow label="Google account" htmlFor="google_email" help={`Leave empty to use the sign-in email (${s.email}).`}>
                  <TextInput name="google_email" type="email" defaultValue={s.google_email ?? ""} placeholder={s.email} />
                </FieldRow>
                <SubmitButton size="sm" variant="secondary">
                  Save Google account
                </SubmitButton>
              </ActionForm>
              {grants.length ? (
                <ul className="mt-4 space-y-1.5 border-t border-line pt-3">
                  {grants.map((g) => (
                    <li key={g.id} className="flex items-start justify-between gap-2 text-[13px]">
                      <a href={driveViewUrl(g.file_id)} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate hover:underline">
                        {g.lesson_titles || g.file_id}
                      </a>
                      <Badge tone={g.state === "granted" ? "success" : g.state === "pending" ? "warning" : "danger"}>{g.state === "granted" ? "Shared" : g.state === "pending" ? "To share" : "To remove"}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 border-t border-line pt-3 text-[12.5px] text-fg-subtle">No Drive videos in their access yet.</p>
              )}
              <Link href="/admin/drive" className="mt-3 inline-block text-[13px] font-medium text-accent-ink hover:underline">
                Open Video sharing
              </Link>
            </Card>
          ) : null}

          {manage ? (
            <Card title="Internal notes" description="Visible to administrators only, never to the student.">
              <ActionForm action={addNote.bind(null, id)} resetOnSuccess guard={false} className="space-y-2">
                <label htmlFor="note-body" className="sr-only">
                  New note
                </label>
                <textarea id="note-body" name="body" rows={3} maxLength={4000} className={inputCls} placeholder="Add a note" />
                <SubmitButton size="sm" variant="secondary" pendingLabel="Adding...">
                  Add note
                </SubmitButton>
              </ActionForm>
              {notes.length ? (
                <ul className="mt-4 space-y-3">
                  {notes.map((n) => (
                    <li key={n.id} className="rounded-md border border-line bg-paper/40 p-3 text-[13.5px]">
                      <p className="whitespace-pre-wrap">{n.body}</p>
                      <p className="mt-1.5 flex items-center justify-between text-[12px] text-fg-subtle">
                        <span>
                          {n.author ?? "Former team member"} · {fmtDate(n.created_at, true)}
                        </span>
                        <ActionButton action={deleteNote.bind(null, n.id)} variant="ghost" confirm={{ title: "Delete this note?", body: "It cannot be recovered.", confirmLabel: "Delete", danger: true }}>
                          Delete
                        </ActionButton>
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </Card>
          ) : null}

          {manage ? (
            <Card title="Signed-in devices">
              {sessions.length ? (
                <>
                  <ul className="mb-3 space-y-2 text-[13px]">
                    {sessions.map((x, i) => (
                      <li key={i}>
                        <span className="block truncate text-fg">{x.user_agent ? x.user_agent.slice(0, 90) : "Unknown device"}</span>
                        <span className="text-fg-subtle">
                          Active {relTime(x.last_seen_at)} · signed in {fmtDate(x.created_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <ActionButton action={signOutStudent.bind(null, id)} confirm={{ title: "Sign out of every device?", body: "They can sign in again with a new email link.", confirmLabel: "Sign out everywhere" }}>
                    Sign out everywhere
                  </ActionButton>
                </>
              ) : (
                <p className="text-[13.5px] text-fg-muted">Not signed in on any device.</p>
              )}
            </Card>
          ) : null}

          {can(user.role, "data.delete") ? (
            <Card title="Delete personal data" className="border-danger/30">
              <p className="mb-3 text-[13.5px] text-fg-muted">
                Deletes the account, profile, notes, enrollments, progress and sign-in history permanently. Payment records are kept for accounting with the payer name only. Export the data first if the person asked for a copy.
              </p>
              <ActionForm action={deleteStudent.bind(null, id)} className="space-y-2" guard={false}>
                <label htmlFor="confirm" className="block text-[13px]">
                  Type <span className="font-mono">{s.email}</span> to confirm
                </label>
                <TextInput name="confirm" autoComplete="off" />
                <SubmitButton variant="danger" size="sm" pendingLabel="Deleting...">
                  Delete permanently
                </SubmitButton>
              </ActionForm>
            </Card>
          ) : null}
        </aside>
      </div>
    </>
  );
}
