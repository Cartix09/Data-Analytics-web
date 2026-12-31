import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { assertNotCrossSite, requirePermission } from "@/lib/server/auth";
import { isSecureRequest } from "@/lib/secure-request";
import { api } from "@/lib/server/api";
import { randomToken } from "@/lib/server/crypto";
import { authorizeUrl, driveApiConfigured } from "@/lib/server/drive-api";

export const dynamic = "force-dynamic";

/** Starts connecting Alish's Google account (owners and administrators only). */
export const GET = api(async (req: Request) => {
  assertNotCrossSite(req);
  const user = await requirePermission("students.manage");
  if (user.role !== "owner" && user.role !== "admin") return NextResponse.redirect(new URL("/admin/drive?google=forbidden", req.url), 303);
  if (!driveApiConfigured()) return NextResponse.redirect(new URL("/admin/drive?google=not-configured", req.url), 303);
  const state = randomToken(24);
  (await cookies()).set("g_drive_state", state, { httpOnly: true, secure: await isSecureRequest(), sameSite: "lax", path: "/api/admin/google", maxAge: 600 });
  return NextResponse.redirect(authorizeUrl(state), 303);
});
