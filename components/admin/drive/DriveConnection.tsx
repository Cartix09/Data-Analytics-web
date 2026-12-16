import { CloudOff, Link2 } from "lucide-react";
import { disconnectDrive } from "@/app/admin/actions/drive";
import type { DriveApiStatus } from "@/lib/server/drive-api";
import { ActionButton } from "../client";
import { Badge, Card, LinkButton, fmtDate } from "../ui";

/** Manual sharing, or automatic sharing through the Drive API once Alish's Google account is connected. */
export function DriveConnection({ status }: { status: DriveApiStatus }) {
  if (!status.configured)
    return (
      <Card title="Sharing mode" description="Manual: you share each video in Drive and record it here.">
        <p className="text-[13px] leading-relaxed text-fg-muted">
          Automatic sharing through the Google Drive API becomes available once a Google Cloud project and OAuth client are set up and their keys are added to the website (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET). See docs/GOOGLE-DRIVE.md.
        </p>
      </Card>
    );
  return (
    <Card title="Sharing mode" description={status.connected ? "Automatic: the website shares and removes access through the Drive API." : "Manual until a Google account is connected."}>
      {status.connected ? (
        <>
          <p className="flex flex-wrap items-center gap-2 text-[14px]">
            <Badge tone="success">Connected</Badge>
            <span className="break-all">{status.email}</span>
          </p>
          <p className="mt-2 text-[12.5px] text-fg-subtle">
            Since {fmtDate(status.connectedAt)}. Access only to the video files chosen in lessons, never the rest of the Drive.
            {status.picker ? "" : " Add GOOGLE_PICKER_API_KEY and GOOGLE_PROJECT_NUMBER to choose videos from Drive in the lesson editor."}
          </p>
          <div className="mt-3">
            <ActionButton
              action={disconnectDrive}
              variant="ghost"
              confirm={{ title: "Disconnect Google Drive?", body: "Automatic sharing stops. Access already given in Drive stays; new sharing work is listed here for you to do by hand.", confirmLabel: "Disconnect" }}
            >
              <CloudOff className="h-3.5 w-3.5" aria-hidden /> Disconnect
            </ActionButton>
          </div>
        </>
      ) : (
        <>
          {status.error ? <p className="mb-3 rounded-md border border-warning/40 bg-warning/5 px-3 py-2 text-[13px]">{status.error}</p> : null}
          <p className="text-[13px] leading-relaxed text-fg-muted">Sign in with the Google account that owns the course videos. The website asks only for access to files you choose for lessons.</p>
          <LinkButton href="/api/admin/google/connect" variant="primary" size="sm" className="mt-3">
            <Link2 className="h-3.5 w-3.5" aria-hidden /> Connect Google Drive
          </LinkButton>
        </>
      )}
    </Card>
  );
}
