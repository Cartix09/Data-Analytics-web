import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/auth";
import { api } from "@/lib/server/api";
import { audit } from "@/lib/server/audit";
import { safeEqual } from "@/lib/server/crypto";
import { completeConnection } from "@/lib/server/drive-api";
import { syncDriveAccess } from "@/lib/server/drive";

export const dynamic = "force-dynamic";

/** Google sends Alish back here after he allows (or refuses) access. */
export const GET = api(async (req: Request) => {
  const user = await requirePermission("students.manage");
  const back = (q: string) => NextResponse.redirect(new URL(`/admin/drive?google=${q}`, req.url), 303);
  if (user.role !== "owner" && user.role !== "admin") return back("forbidden");
  const u = new URL(req.url).searchParams;
  const store = await cookies();
  const expected = store.get("g_drive_state")?.value ?? "";
  store.delete({ name: "g_drive_state", path: "/api/admin/google" });
  const state = u.get("state") ?? "";
  if (!expected || !state || !safeEqual(state, expected)) return back("expired");
  if (u.get("error")) return back("denied");
  const code = u.get("code");
  if (!code) return back("denied");
  const r = await completeConnection(code, user.id);
  if (!r.ok) {
    await audit(user, { action: "drive.connect_failed", summary: r.error });
    return back(`error&reason=${encodeURIComponent(r.error)}`);
  }
  await audit(user, { action: "drive.connected", summary: `Connected Google Drive (${r.email}) for automatic video sharing` });
  await syncDriveAccess().catch((e) => console.error("Drive access sync failed", e));
  return back("connected");
});
