import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { AlertTriangle, CheckCircle2, ExternalLink, FolderLock } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { all } from "@/lib/server/db";
import { driveCounts, driveQueue, lastDriveSync, syncDriveAccessIfStale, type GrantListRow } from "@/lib/server/drive";
import { driveApiStatus } from "@/lib/server/drive-api";
import { driveViewUrl } from "@/lib/video";
import { approveGoogleEmail, checkDriveAccessNow, declineGoogleEmail, markAccountShared, markDriveRemoved, markDriveShared } from "@/app/admin/actions/drive";
import { ActionButton, CopyButton } from "@/components/admin/client";
import { Card, EmptyState, PageHeader, Stat, relTime } from "@/components/admin/ui";
import { DriveConnection } from "@/components/admin/drive/DriveConnection";

export const metadata: Metadata = { title: "Video sharing" };

function group(rows: GrantListRow[]) {
  const m = new Map<string, { email: string; students: Map<string, string>; files: Map<string, GrantListRow> }>();
  for (const r of rows) {
    const g = m.get(r.google_email) ?? { email: r.google_email, students: new Map(), files: new Map() };
    if (r.user_id) g.students.set(r.user_id, r.student_name || r.student_email || "Student");
    if (!g.files.has(r.file_id)) g.files.set(r.file_id, r);
    m.set(r.google_email, g);
  }
  return [...m.values()];
}

const GOOGLE_RESULT: Record<string, { tone: "success" | "warning"; text: string }> = {
  connected: { tone: "success", text: "Google Drive connected. Sharing now happens automatically." },
  denied: { tone: "warning", text: "Google access was not granted. Nothing changed." },
  expired: { tone: "warning", text: "The connection attempt expired. Start again with Connect Google Drive." },
  forbidden: { tone: "warning", text: "Only an owner or administrator can connect Google Drive." },
  "not-configured": { tone: "warning", text: "The Google OAuth client is not set up yet (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)." },
};

export default async function DrivePage({ searchParams }: { searchParams: Promise<{ google?: string; reason?: string }> }) {
  await requireStaffPage("students.manage");
  const { google, reason } = await searchParams;
  const notice = google === "error" ? { tone: "warning" as const, text: reason?.slice(0, 300) || "Google could not be connected." } : google ? GOOGLE_RESULT[google] : undefined;
  // Expiry dates pass without anyone saving anything: re-check when this page is opened.
  await syncDriveAccessIfStale(60_000).catch((e) => console.error("Drive access sync failed", e));
  const [queue, counts, synced, requests, api] = await Promise.all([
    driveQueue(),
    driveCounts(),
    lastDriveSync(),
    all<{ id: string; name: string; email: string; google_email: string | null; google_email_requested: string }>(
      `SELECT id, name, email, google_email, google_email_requested FROM users WHERE role = 'student' AND google_email_requested IS NOT NULL ORDER BY updated_at`
    ),
    driveApiStatus(),
  ]);
  // Long lists show the first accounts; the totals above count everything.
  const SHOWN = 60;
  const shareGroups = group(queue.filter((r) => r.state === "pending"));
  const removeGroups = group(queue.filter((r) => r.state === "revoke_pending"));
  const toShare = shareGroups.slice(0, SHOWN);
  const toRemove = removeGroups.slice(0, SHOWN);
  const moreNote = (shown: number, total: number) =>
    total > shown ? <p className="border-t border-line px-5 py-3 text-[13px] text-fg-muted sm:px-6">Showing the first {shown} of {total} items. Record these and the next ones appear.</p> : null;

  return (
    <>
      <PageHeader
        title="Video sharing"
        description="Course videos stored in Google Drive stay private. Each student's Google account is given viewer access to exactly the videos their enrollment opens, and loses it when that access ends. This page lists what to share and remove in Drive."
        actions={<ActionButton action={checkDriveAccessNow}>Check access now</ActionButton>}
      />
      {notice ? (
        <p role="status" className={notice.tone === "success" ? "mb-6 rounded-lg border border-success/30 bg-success/5 px-4 py-3 text-[14px]" : "mb-6 rounded-lg border border-warning/40 bg-warning/5 px-4 py-3 text-[14px]"}>
          {notice.text}
        </p>
      ) : null}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="To share" value={counts.pending} hint="Viewer access still to add" />
        <Stat label="To remove" value={counts.revoke} hint="Access that has ended" />
        <Stat label="Shared" value={counts.granted} hint="Recorded viewer access" />
        <Stat label="Last checked" value={synced ? relTime(synced) : "Never"} hint="Also after every access change" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          {requests.length ? (
            <Card title="Google account changes to confirm" description="Students asked for their videos to be shared with a different Google account. Nothing changes until you approve.">
              <ul className="divide-y divide-line">
                {requests.map((r) => (
                  <li key={r.id} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 text-[14px]">
                      <Link href={`/admin/students/${r.id}`} className="font-medium hover:underline">
                        {r.name || r.email}
                      </Link>
                      <p className="text-[13px] text-fg-muted">
                        From {r.google_email ?? r.email} to <span className="font-medium text-fg">{r.google_email_requested}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <ActionButton action={approveGoogleEmail.bind(null, r.id)} variant="primary">
                        Approve
                      </ActionButton>
                      <ActionButton action={declineGoogleEmail.bind(null, r.id)} variant="ghost">
                        Decline
                      </ActionButton>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card title="To share in Drive" description={api.connected ? "Shared automatically through the Drive API. Anything listed here is waiting for a retry or failed: see the error." : "Open each video in Drive, choose Share, add the Google account as Viewer, then record it here."} padded={false}>
            {toShare.length ? (
              <ul className="divide-y divide-line">
                {toShare.map((g) => (
                  <li key={g.email} className="px-5 py-4 sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-1 text-[14.5px] font-medium">
                          <span className="break-all">{g.email}</span> <CopyButton text={g.email} label="Copy email" />
                        </p>
                        <p className="text-[12.5px] text-fg-subtle">
                          {[...g.students.entries()].map(([id, name], i) => (
                            <span key={id}>
                              {i ? ", " : ""}
                              <Link href={`/admin/students/${id}`} prefetch={false} className="hover:underline">
                                {name}
                              </Link>
                            </span>
                          ))}
                        </p>
                      </div>
                      {g.files.size > 1 ? (
                        <ActionButton action={markAccountShared.bind(null, g.email)} variant="secondary">
                          Mark all {g.files.size} as shared
                        </ActionButton>
                      ) : null}
                    </div>
                    <ul className="mt-3 space-y-2">
                      {[...g.files.values()].map((f) => (
                        <FileRow key={f.file_id} f={f}>
                          <ActionButton action={markDriveShared.bind(null, f.file_id, g.email)} variant="primary">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Mark as shared
                          </ActionButton>
                        </FileRow>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="Nothing to share" body="Every student with access to a Drive video has been given viewer access." />
            )}
            {toShare.length ? moreNote(toShare.reduce((n, g) => n + g.files.size, 0), counts.pending) : null}
          </Card>

          <Card title="To remove in Drive" description="Access that has ended: the enrollment expired, was paused or revoked, the module was removed, or the student changed Google account. Remove the person from the file's sharing, then record it." padded={false}>
            {toRemove.length ? (
              <ul className="divide-y divide-line">
                {toRemove.map((g) => (
                  <li key={g.email} className="px-5 py-4 sm:px-6">
                    <p className="flex flex-wrap items-center gap-1 text-[14.5px] font-medium">
                      <span className="break-all">{g.email}</span> <CopyButton text={g.email} label="Copy email" />
                    </p>
                    <p className="text-[12.5px] text-fg-subtle">{g.students.size ? [...g.students.values()].join(", ") : "Deleted student"}</p>
                    <ul className="mt-3 space-y-2">
                      {[...g.files.values()].map((f) => (
                        <FileRow key={f.file_id} f={f}>
                          <ActionButton action={markDriveRemoved.bind(null, f.file_id, g.email)} variant="secondary">
                            Mark as removed
                          </ActionButton>
                        </FileRow>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="Nothing to remove" body="No one has Drive access they should no longer have." />
            )}
            {toRemove.length ? moreNote(toRemove.reduce((n, g) => n + g.files.size, 0), counts.revoke) : null}
          </Card>
        </div>

        <aside className="space-y-6">
          <DriveConnection status={api} />
          <Card title="How to share a video">
            <ol className="list-decimal space-y-2 pl-5 text-[13.5px] leading-relaxed text-fg-muted">
              <li>Open the video with Open in Drive and choose Share.</li>
              <li>Under General access, keep Restricted. Never use Anyone with the link.</li>
              <li>Add the student&apos;s Google account (Copy email), set the role to Viewer and send.</li>
              <li>Come back here and choose Mark as shared.</li>
            </ol>
            <p className="mt-3 text-[12.5px] text-fg-subtle">
              Once per video, in Share, then the settings gear: untick &quot;Viewers and commenters can see the option to download, print and copy&quot;. This hides the download button; it cannot stop screen recording.
            </p>
          </Card>
          <Card title="How to remove access">
            <ol className="list-decimal space-y-2 pl-5 text-[13.5px] leading-relaxed text-fg-muted">
              <li>Open the video with Open in Drive and choose Share.</li>
              <li>Next to the student&apos;s account, open the role menu and choose Remove access, then Save.</li>
              <li>Record it here with Mark as removed.</li>
            </ol>
            <p className="mt-3 text-[12.5px] text-fg-subtle">
              If the video sits in a shared folder, access given on the folder cannot be removed on the video alone. Share videos individually, not through folders.
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}

function FileRow({ f, children }: { f: GrantListRow; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-2 rounded-md border border-line px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="truncate text-[13.5px] font-medium">{f.lesson_titles || "Video no longer used in a lesson"}</p>
        <p className="flex items-center gap-2 text-[12px] text-fg-subtle">
          <FolderLock className="h-3 w-3 shrink-0" aria-hidden />
          <span className="truncate font-mono">{f.file_id}</span>
        </p>
        {f.error ? (
          <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] leading-snug text-danger">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
            <span>{f.error}</span>
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <a href={driveViewUrl(f.file_id)} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong px-3 text-[13px] font-medium hover:bg-paper">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open in Drive
        </a>
        {children}
      </div>
    </li>
  );
}
