import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { ArrowRight, CircleAlert } from "lucide-react";
import { authConfigured, requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { all, cfEnv, first } from "@/lib/server/db";
import { inboxConfigured, senderVerified } from "@/lib/email";
import { KIND_LABELS, STATUS_LABELS, type EnquiryStatus } from "@/lib/server/enquiries";
import { sectionOverview } from "@/lib/server/content-admin";
import { enTitle } from "@/lib/server/courses-admin";
import { Badge, Card, PageHeader, Stat, fmtMoney, relTime, statusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const user = await requireStaffPage("overview.view");
  const r = user.role;
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const in30 = new Date(now + 30 * 86_400_000).toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + "01";
  const instructor = r === "instructor";
  const courseFilter = instructor ? ` AND c.instructor_id = ?` : "";
  const cp = instructor ? [user.id] : [];

  const [enq, learn, money, recentEnquiries, recentActivity, sections, courses] = await Promise.all([
    can(r, "enquiries.view")
      ? first<{ fresh: number; open: number; last30: number }>(
          `SELECT SUM(status = 'new') AS fresh, SUM(status NOT IN ('closed', 'archived', 'accepted')) AS open, SUM(created_at > ?) AS last30 FROM enquiries`,
          now - 30 * 86_400_000
        )
      : null,
    // "Learning this week" looks up each person through the lesson_progress_recent index
    // (user, updated_at) instead of reading every progress row.
    can(r, "students.view")
      ? first<{ students: number; active: number; expiring: number; learning: number }>(
          `SELECT
             (SELECT COUNT(DISTINCT e.user_id) FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.status = 'active'${courseFilter}) AS students,
             (SELECT COUNT(*) FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.status = 'active' AND (e.expires_on IS NULL OR e.expires_on >= ?)${courseFilter}) AS active,
             (SELECT COUNT(*) FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.status = 'active' AND e.expires_on BETWEEN ? AND ?${courseFilter}) AS expiring,
             (SELECT COUNT(*) FROM users u WHERE EXISTS (SELECT 1 FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id JOIN course_modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id WHERE p.user_id = u.id AND p.updated_at > ?${courseFilter})) AS learning`,
          ...cp,
          today,
          ...cp,
          today,
          in30,
          ...cp,
          now - 7 * 86_400_000,
          ...cp
        )
      : null,
    can(r, "payments.view") ? all<{ currency: string; total: number }>(`SELECT currency, SUM(amount_minor) AS total FROM payments WHERE status = 'received' AND paid_on >= ? GROUP BY currency`, monthStart) : [],
    can(r, "enquiries.view")
      ? all<{ id: string; name: string | null; email: string | null; company: string | null; kind: string; status: EnquiryStatus; created_at: number }>(`SELECT id, name, email, company, kind, status, created_at FROM enquiries ORDER BY created_at DESC LIMIT 6`)
      : [],
    can(r, "audit.view") ? all<{ id: number; at: number; summary: string; actor: string | null }>(`SELECT a.id, a.at, a.summary, COALESCE(NULLIF(u.name, ''), u.email, a.actor_email) AS actor FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.at DESC, a.id DESC LIMIT 8`) : [],
    can(r, "content.edit") ? sectionOverview() : [],
    // The course title only, not the whole course page content.
    can(r, "courses.view")
      ? all<{ id: string; content: string; status: string }>(
          `SELECT c.id, CASE WHEN json_valid(c.content) THEN json_object('title', json_extract(c.content, '$.title')) ELSE '{}' END AS content, c.status FROM courses c WHERE c.status <> 'archived'${courseFilter} ORDER BY c.position`,
          ...cp
        )
      : [],
  ]);

  const env = cfEnv();
  const setup: { label: string; href?: string }[] = [];
  if (can(r, "data.export")) {
    if (!authConfigured()) setup.push({ label: "Email sign-in is off: set AUTH_SECRET, RESEND_API_KEY and a verified RESEND_FROM.", href: "/admin/settings" });
    else if (!senderVerified()) setup.push({ label: "Verify a sending domain so sign-in links reach everyone.", href: "/admin/settings" });
    if (!inboxConfigured()) setup.push({ label: "Set CONTACT_TO_EMAIL so new enquiries are emailed to you.", href: "/admin/settings" });
    if (!env?.MEDIA || !env?.PRIVATE_MEDIA) setup.push({ label: "Connect the R2 storage buckets for images, videos and downloads.", href: "/admin/settings" });
  }
  const changes = sections.filter((s) => s.state === "changes");
  const missingAz = sections.reduce((n, s) => n + s.missingAz, 0);

  return (
    <>
      <PageHeader title={`Hello${user.name ? `, ${user.name.split(" ")[0]}` : ""}`} description="What needs attention, from live data." />
      {setup.length ? (
        <Card className="mb-6 border-warning/40 bg-warning/5" title="Finish setting up">
          <ul className="space-y-2 text-[14px]">
            {setup.map((s) => (
              <li key={s.label} className="flex items-start gap-2">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                {s.href ? (
                  <Link href={s.href} className="hover:underline underline-offset-4">
                    {s.label}
                  </Link>
                ) : (
                  s.label
                )}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {enq ? <Stat label="New enquiries" value={enq.fresh ?? 0} hint={`${enq.open ?? 0} open · ${enq.last30 ?? 0} in the last 30 days`} href="/admin/enquiries?status=new" /> : null}
        {learn ? <Stat label={instructor ? "Your students" : "Students with access"} value={learn.students ?? 0} hint={`${learn.active ?? 0} active enrollments`} href="/admin/students" /> : null}
        {learn ? <Stat label="Learning this week" value={learn.learning ?? 0} hint="Students who opened a lesson in 7 days" /> : null}
        {learn && can(r, "access.manage") ? <Stat label="Access ending soon" value={learn.expiring ?? 0} hint="Enrollments expiring within 30 days" href="/admin/access?expiring=soon" /> : null}
        {money.length ? <Stat label="Received this month" value={money.map((m) => fmtMoney(m.total, m.currency)).join(" + ")} hint="Recorded payments" href="/admin/payments" /> : null}
        {sections.length ? <Stat label="Unpublished changes" value={changes.length} hint={`${missingAz} texts without Azerbaijani`} href="/admin/website" /> : null}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {recentEnquiries.length || can(r, "enquiries.view") ? (
          <Card
            title="Latest enquiries"
            padded={false}
            actions={
              <Link href="/admin/enquiries" className="inline-flex items-center gap-1 text-[13px] text-fg-muted hover:text-fg">
                All <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            }
          >
            {recentEnquiries.length ? (
              <ul className="divide-y divide-line">
                {recentEnquiries.map((e) => (
                  <li key={e.id}>
                    <Link href={`/admin/enquiries/${e.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-paper/50 sm:px-6">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium">{e.name || e.email}</span>
                        <span className="block truncate text-[12.5px] text-fg-subtle">
                          {KIND_LABELS[e.kind] ?? e.kind}
                          {e.company ? ` · ${e.company}` : ""} · {relTime(e.created_at)}
                        </span>
                      </span>
                      <Badge tone={statusTone(e.status)}>{STATUS_LABELS[e.status]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-6 py-8 text-center text-[14px] text-fg-muted">No enquiries yet.</p>
            )}
          </Card>
        ) : null}

        {courses.length ? (
          <Card title={instructor ? "Your courses" : "Courses"} padded={false}>
            <ul className="divide-y divide-line">
              {courses.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/courses/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-paper/50 sm:px-6">
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{enTitle(c.content)}</span>
                    <Badge tone={statusTone(c.status)}>{c.status === "published" ? "Published" : "Draft"}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {changes.length ? (
          <Card title="Website sections with unpublished changes" padded={false}>
            <ul className="divide-y divide-line">
              {changes.map((s) => (
                <li key={s.def.key}>
                  <Link href={`/admin/website/${s.def.key}`} className="flex items-center justify-between px-5 py-3 text-[14px] hover:bg-paper/50 sm:px-6">
                    {s.def.title}
                    <span className="text-[12.5px] text-fg-subtle">{s.draftUpdatedAt ? `edited ${relTime(s.draftUpdatedAt)}` : ""}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {recentActivity.length ? (
          <Card
            title="Recent activity"
            padded={false}
            actions={
              <Link href="/admin/activity" className="inline-flex items-center gap-1 text-[13px] text-fg-muted hover:text-fg">
                All <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            }
          >
            <ul className="divide-y divide-line">
              {recentActivity.map((a) => (
                <li key={a.id} className="px-5 py-3 text-[13.5px] sm:px-6">
                  <p>{a.summary}</p>
                  <p className="text-[12px] text-fg-subtle">
                    {a.actor ?? "System or visitor"} · {relTime(a.at)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
      </div>
    </>
  );
}
