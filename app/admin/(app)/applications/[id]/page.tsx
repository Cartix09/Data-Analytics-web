import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { notFound } from "next/navigation";
import { Mail, RefreshCw } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { applicationCourses, conversionState, courseModules, getApplication } from "@/lib/server/applications";
import { enquiryActivity, enquiryAssignees, type EnquiryDetails } from "@/lib/server/enquiries";
import { enTitle } from "@/lib/server/courses-admin";
import { addEnquiryNote, retryNotification } from "@/app/admin/actions/enquiries";
import { deleteApplication } from "@/app/admin/actions/applications";
import { EXPERIENCE, FORMATS, STAGE_LABELS, stageTone } from "@/lib/applications";
import { getDict } from "@/lib/i18n";
import { waContactHref } from "@/lib/whatsapp";
import { AssignSelect } from "@/components/admin/enquiries/EnquiryControls";
import { ConvertForm, StageSelect } from "@/components/admin/applications/ApplicationControls";
import { ActionButton, ActionForm, SubmitButton } from "@/components/admin/client";
import { Badge, Card, LinkButton, PageHeader, fmtDate, inputCls, statusTone } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import type { CampaignRequest } from "@/lib/server/enquiries";

const INTENT: Record<CampaignRequest["intent"], string> = { join: "Join the whole bootcamp", free: "The free module", modules: "Single modules" };

export const metadata: Metadata = { title: "Course application" };

const NOTIFY: Record<string, string> = { sent: "Team notified by email", failed: "Team email failed", pending: "Team email pending", not_configured: "No team inbox configured" };

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaffPage("enquiries.view");
  const { id } = await params;
  const a = await getApplication(id);
  if (!a) notFound();
  const manage = can(user.role, "enquiries.manage");
  const canConvert = can(user.role, "students.manage") && can(user.role, "access.manage");
  const [activity, assignees, courses, modules, conv] = await Promise.all([
    enquiryActivity(id),
    enquiryAssignees(),
    canConvert ? applicationCourses() : Promise.resolve([]),
    canConvert && a.course_id ? courseModules(a.course_id) : Promise.resolve([]),
    canConvert ? conversionState(a.email, a.course_id) : Promise.resolve({ user: null, enrollment: null }),
  ]);
  let details: EnquiryDetails | null = null;
  try {
    details = JSON.parse(a.details || "null");
  } catch {}
  const en = getDict("en").forms.application;
  const experience = (EXPERIENCE as readonly string[]).includes(a.experience ?? "") ? en.experiences[a.experience as (typeof EXPERIENCE)[number]] : a.experience;
  const format = (FORMATS as readonly string[]).includes(a.learning_format ?? "") ? en.formats[a.learning_format as (typeof FORMATS)[number]] : a.learning_format;
  const courseTitle = a.course_content ? enTitle(a.course_content) : a.service || a.course_slug || "Unknown course";
  const message = details?.blocks?.[0]?.body ?? a.message;
  const wa = waContactHref(a.phone ?? "");
  const blocked = !a.email
    ? "This application has no email address, so no student account can be created from it."
    : conv.user && conv.user.role !== "student"
      ? "This email address belongs to a team member. Add them as a student from the Students page with a separate email."
      : conv.user?.status === "suspended"
        ? "A suspended student account uses this email. Restore it on the student's page first."
        : null;

  let campaign: CampaignRequest | null = null;
  try {
    campaign = a.campaign ? (JSON.parse(a.campaign) as CampaignRequest) : null;
  } catch {}
  const source = campaign?.source ? [campaign.source.source, campaign.source.medium, campaign.source.campaign, campaign.source.content].filter(Boolean).join(" / ") : "";
  // Start the conversion from what they asked for; the person converting can change everything.
  const freeIds = modules.length && campaign?.intent === "free" ? (campaign.modules ?? []).map((m) => m.id).filter((x): x is string => !!x) : [];
  const preselect = campaign
    ? {
        full: campaign.intent === "join",
        moduleIds: campaign.intent === "join" ? [] : [...freeIds, ...(campaign.intent === "modules" ? campaign.modules.map((m) => m.id).filter((x): x is string => !!x) : [])],
        paymentStatus: campaign.intent === "free" ? "complimentary" : undefined,
      }
    : undefined;
  const priceMatch = campaign?.intent === "join" ? /^(\d+(?:[.,]\d+)?)\s+([A-Z]{3})/.exec(campaign.price) : null;
  const payment = can(user.role, "payments.manage") && campaign?.intent !== "free" ? { amount: priceMatch?.[1] ?? "", currency: priceMatch?.[2] ?? "AZN" } : null;
  const rows: [string, React.ReactNode][] = [
    ["Course", a.course_id ? <Link href={`/admin/courses/${a.course_id}`} className="text-accent-ink hover:underline">{courseTitle}</Link> : courseTitle],
    ...(campaign
      ? ([
          ["Asked for", <span key="intent" className="font-medium">{INTENT[campaign.intent] ?? campaign.intent}</span>],
          ["Modules", campaign.modules.length ? campaign.modules.map((m) => `Module ${m.n}: ${m.title}`).join(", ") : null],
          ["Price on the page", campaign.price],
          ["Came from", source || "Direct visit or unknown"],
        ] as [string, React.ReactNode][])
      : []),
    ["Name", a.name],
    ["Email", a.email ? <a href={`mailto:${a.email}`} className="text-accent-ink hover:underline">{a.email}</a> : null],
    ["WhatsApp or phone", a.phone ? (wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">{a.phone}</a> : a.phone) : null],
    ["Experience", experience],
    ["Preferred format", format],
    ["Language", a.locale === "az" ? "Azerbaijani" : "English"],
    ["Sent from", a.page],
  ];

  return (
    <>
      <PageHeader
        crumbs={campaign ? [{ href: "/admin/bootcamp/applications", label: "Bootcamp applications" }] : [{ href: "/admin/applications", label: "Course applications" }]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {a.name || a.email || a.ref}
            <Badge tone={stageTone(a.stage)}>{STAGE_LABELS[a.stage]}</Badge>
          </span>
        }
        description={`${a.kind === "waitlist" ? "Waiting list" : campaign ? "Bootcamp campaign application" : "Course application"} · ${a.ref} · received ${fmtDate(a.created_at, true)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {a.email ? (
              <LinkButton href={`mailto:${a.email}?subject=${encodeURIComponent(`Re: ${details?.subject ?? "Your application"} (${a.ref})`)}`} variant="primary" size="sm">
                <Mail className="h-3.5 w-3.5" aria-hidden /> Reply by email
              </LinkButton>
            ) : null}
            {wa ? (
              <LinkButton href={wa} size="sm" external>
                <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
              </LinkButton>
            ) : null}
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <Card title="Application">
            <dl className="grid gap-x-6 gap-y-3 text-[14px] sm:grid-cols-[11rem_1fr]">
              {rows
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-fg-muted">{k}</dt>
                    <dd className="break-words">{v}</dd>
                  </div>
                ))}
            </dl>
            {message ? (
              <div className="mt-5 border-t border-line pt-4">
                <p className="mb-1.5 text-[13px] font-medium text-fg-muted">Questions or information</p>
                <p className="whitespace-pre-wrap break-words text-[14.5px] leading-relaxed">{message}</p>
              </div>
            ) : null}
          </Card>

          <Card title="Activity" description="Stage changes, notes and emails, newest first.">
            {manage ? (
              <ActionForm action={addEnquiryNote.bind(null, id)} resetOnSuccess guard={false} className="mb-5 space-y-2">
                <label htmlFor="note" className="sr-only">
                  Add a note
                </label>
                <textarea id="note" name="body" rows={3} maxLength={4000} placeholder="Add an internal note: a call, payment details sent, next steps" className={inputCls} />
                <SubmitButton size="sm" variant="secondary" pendingLabel="Adding...">
                  Add note
                </SubmitButton>
              </ActionForm>
            ) : null}
            <ol className="space-y-3 border-l border-line pl-4">
              {activity.map((x) => (
                <li key={x.id} className="text-[13.5px]">
                  <p className="text-[12px] text-fg-subtle">
                    {fmtDate(x.at, true)}
                    {x.actor_name || x.actor_email ? ` · ${x.actor_name || x.actor_email}` : ""}
                  </p>
                  <p className={x.kind === "note" ? "mt-0.5 whitespace-pre-wrap rounded-md bg-paper/60 p-2.5" : "mt-0.5 text-fg-muted"}>{x.body}</p>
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
                  <StageSelect id={id} stage={a.stage} enrolled={!!a.enrollment_id} />
                  <AssignSelect id={id} assigned={a.assigned_to} options={assignees} />
                </>
              ) : (
                <p className="text-[14px]">Assigned to {a.assignee ?? "nobody"}</p>
              )}
            </div>
          </Card>
          {canConvert ? (
            a.stage === "enrolled" && a.app_user_id ? (
              <Card title="Student">
                <p className="text-[14px]">Converted into a student with access to the course.</p>
                <LinkButton href={`/admin/students/${a.app_user_id}`} size="sm" className="mt-3">
                  Open the student
                </LinkButton>
              </Card>
            ) : (
              <Card title="Convert to student" description="Creates the student account (or reuses the one with this email), enrolls them and records the stage as Enrolled.">
                <ConvertForm
                  id={id}
                  courseId={a.course_id}
                  courses={courses}
                  modules={modules}
                  existingStudent={conv.user && conv.user.role === "student" ? { id: conv.user.id, name: conv.user.name } : null}
                  existingEnrollment={conv.enrollment ? { status: conv.enrollment.status, fullAccess: !!conv.enrollment.full_access } : null}
                  blocked={blocked}
                  preselect={preselect}
                  payment={payment}
                />
              </Card>
            )
          ) : null}
          <Card title="Notification">
            <p className="text-[14px]">
              <Badge tone={statusTone(a.notify_status)}>{NOTIFY[a.notify_status] ?? a.notify_status}</Badge>
            </p>
            {a.notify_error ? <p className="mt-2 text-[13px] text-fg-muted">{a.notify_error}</p> : null}
            <p className="mt-2 text-[12.5px] text-fg-subtle">Attempts: {a.notify_attempts}. The application is stored either way.</p>
            {manage && a.notify_status !== "sent" ? (
              <div className="mt-3">
                <ActionButton action={retryNotification.bind(null, id)}>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Send notification again
                </ActionButton>
              </div>
            ) : null}
          </Card>
          {can(user.role, "data.delete") ? (
            <Card title="Delete">
              <p className="mb-3 text-[13px] text-fg-muted">Permanently deletes this application and the personal data in it. A student account created from it is kept.</p>
              <ActionButton action={deleteApplication.bind(null, id)} variant="danger" confirm={{ title: "Delete this application permanently?", body: "The application, its notes and the contact details are deleted. This cannot be undone.", confirmLabel: "Delete permanently", danger: true }}>
                Delete application
              </ActionButton>
            </Card>
          ) : null}
        </aside>
      </div>
    </>
  );
}
