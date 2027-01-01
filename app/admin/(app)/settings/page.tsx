import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CheckCircle2, CircleAlert, CircleMinus } from "lucide-react";
import { authConfigured, requireStaffPage } from "@/lib/server/auth";
import { all, cfEnv, first } from "@/lib/server/db";
import { emailConfigured, inboxConfigured, senderVerified } from "@/lib/email";
import { webhookConfigured } from "@/lib/enquiry-log";
import { contentHealth } from "@/lib/cms/store";
import { resolveSiteUrl } from "@/content/site";
import { cleanUp, sendTestEmail } from "@/app/admin/actions/settings";
import { ActionButton } from "@/components/admin/client";
import { Card, LinkButton, PageHeader, fmtBytes, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Settings and status" };

type State = "ok" | "warn" | "off";

function Check({ state, title, children }: { state: State; title: string; children: ReactNode }) {
  const icon = state === "ok" ? <CheckCircle2 className="h-5 w-5 text-success" aria-hidden /> : state === "warn" ? <CircleAlert className="h-5 w-5 text-warning" aria-hidden /> : <CircleMinus className="h-5 w-5 text-fg-subtle" aria-hidden />;
  return (
    <li className="flex gap-3 py-3.5">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[14.5px] font-medium">
          {title} <span className="sr-only">({state === "ok" ? "working" : state === "warn" ? "needs attention" : "not set up"})</span>
        </p>
        <div className="mt-0.5 text-[13.5px] leading-relaxed text-fg-muted">{children}</div>
      </div>
    </li>
  );
}

async function bucketOk(b: R2Bucket | undefined) {
  if (!b) return false;
  try {
    await b.head("__healthcheck__");
    return true;
  } catch {
    return false;
  }
}

export default async function SettingsPage() {
  const user = await requireStaffPage("data.export");
  const env = cfEnv();
  const [migrations, counts, storage, version, pub, priv] = await Promise.all([
    all<{ name: string; applied_at: string }>(`SELECT name, applied_at FROM d1_migrations ORDER BY id`).catch(() => []),
    first<{ users: number; students: number; courses: number; enquiries: number }>(
      `SELECT (SELECT COUNT(*) FROM users WHERE role <> 'student') AS users, (SELECT COUNT(*) FROM users WHERE role = 'student') AS students, (SELECT COUNT(*) FROM courses) AS courses, (SELECT COUNT(*) FROM enquiries) AS enquiries`
    ),
    all<{ bucket: string; n: number; bytes: number }>(`SELECT bucket, COUNT(*) AS n, COALESCE(SUM(size), 0) AS bytes FROM media WHERE status = 'ready' GROUP BY bucket`),
    first<{ value: string }>(`SELECT value FROM app_meta WHERE key = 'content_version'`),
    bucketOk(env?.MEDIA),
    bucketOk(env?.PRIVATE_MEDIA),
  ]);
  const health = contentHealth();
  const secretOk = (process.env.AUTH_SECRET?.length ?? 0) >= 32;
  const from = process.env.RESEND_FROM?.trim();
  const bytes = (b: string) => storage.find((s) => s.bucket === b);
  return (
    <>
      <PageHeader title="Settings and status" description="Whether each part of the platform is connected and working. Secret values are never shown here." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <Card title="Platform">
            <ul className="divide-y divide-line">
              <Check state="ok" title="Database (Cloudflare D1)">
                Connected. {counts?.users ?? 0} team members, {counts?.students ?? 0} students, {counts?.courses ?? 0} courses, {counts?.enquiries ?? 0} enquiries.
                {migrations.length ? ` Schema: ${migrations.map((m) => m.name.replace(/\.sql$/, "")).join(", ")}.` : ""}
              </Check>
              <Check state={pub ? "ok" : "warn"} title="Website files (Cloudflare R2, public bucket)">
                {pub ? `Connected. ${bytes("public")?.n ?? 0} files, ${fmtBytes(bytes("public")?.bytes ?? 0)}.` : "Not connected: image uploads will fail. Add the MEDIA bucket binding (docs/CLOUDFLARE.md)."}
              </Check>
              <Check state={priv ? "ok" : "warn"} title="Course files (Cloudflare R2, private bucket)">
                {priv ? `Connected. ${bytes("private")?.n ?? 0} files, ${fmtBytes(bytes("private")?.bytes ?? 0)}.` : "Not connected: video and download uploads will fail. Add the PRIVATE_MEDIA bucket binding."}
              </Check>
              <Check state={health.lastError ? "warn" : "ok"} title="Website content">
                {health.lastError ? `The last attempt to load published content failed at ${fmtDate(health.lastError.at, true)}: ${health.lastError.message}. Visitors see the previous or built-in text.` : `Loading normally. Content version ${version?.value ?? "1"}.`}
              </Check>
              <Check state="ok" title="Website address">
                {resolveSiteUrl()}
              </Check>
            </ul>
          </Card>
          <Card title="Email and sign-in">
            <ul className="divide-y divide-line">
              <Check state={emailConfigured() ? "ok" : "warn"} title="Email service (Resend)">
                {emailConfigured() ? "API key set." : "RESEND_API_KEY is missing: no email can be sent."}
              </Check>
              <Check state={senderVerified() ? "ok" : "warn"} title="Sending address">
                {senderVerified() ? `Sending as ${from}.` : "No verified sending domain (RESEND_FROM). Until it is set, email only reaches the Resend account owner, so sign-in links to students and staff cannot be delivered."}
              </Check>
              <Check state={inboxConfigured() ? "ok" : "warn"} title="Team inbox for enquiries">
                {inboxConfigured() ? "Enquiry notifications are emailed to the team inbox (CONTACT_TO_EMAIL)." : "CONTACT_TO_EMAIL is not set. Enquiries are still stored here, but nobody is emailed."}
              </Check>
              <Check state={secretOk ? "ok" : "warn"} title="Sign-in secret">
                {secretOk ? "AUTH_SECRET is set." : "AUTH_SECRET is missing or shorter than 32 characters."}
              </Check>
              <Check state={authConfigured() ? "ok" : "warn"} title="Email sign-in">
                {authConfigured() ? "On. Team and students can request sign-in links." : "Off in production until the database, AUTH_SECRET, the email key and a verified sender are all in place."}
              </Check>
              <Check state={webhookConfigured() ? "ok" : "off"} title="Google Sheets copy of enquiries (optional)">
                {webhookConfigured() ? "On: each new enquiry is also copied to the sheet." : "Not set up. Optional: the admin panel is the main record."}
              </Check>
            </ul>
            {emailConfigured() ? (
              <div className="mt-4 border-t border-line pt-4">
                <ActionButton action={sendTestEmail}>Send a test email to {user.email}</ActionButton>
              </div>
            ) : null}
          </Card>
        </div>
        <aside className="space-y-6">
          {user.role === "owner" ? (
            <Card title="Backup" description="A JSON copy of every record: content, courses, students, enrollments, payments, enquiries and the activity log. Sign-in sessions and links are left out. Files in storage are not included.">
              <LinkButton href="/api/admin/export" variant="primary" size="sm">
                Download backup
              </LinkButton>
              <p className="mt-3 text-[12.5px] text-fg-subtle">Contains personal data: store it securely. Full database backups and restores are described in docs/OPERATIONS.md.</p>
            </Card>
          ) : null}
          <Card title="Maintenance">
            <p className="mb-3 text-[13.5px] text-fg-muted">Removes expired sign-in sessions and links, and uploads that were never finished. This also happens automatically over time.</p>
            <ActionButton action={cleanUp}>Clean up now</ActionButton>
          </Card>
        </aside>
      </div>
    </>
  );
}
