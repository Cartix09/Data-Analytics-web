import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/server/auth";
import { isStaff } from "@/lib/auth/roles";
import { PREVIEW_COOKIE } from "@/lib/cms/store";
import { isSecureRequest } from "@/lib/secure-request";

/** Turns on preview of unpublished changes for this browser (staff only) and opens the page. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || !isStaff(user.role)) return NextResponse.redirect(new URL("/admin/login", req.url));
  const path = new URL(req.url).searchParams.get("path") ?? "/";
  const safe = path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/admin") ? path : "/";
  (await cookies()).set(PREVIEW_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: await isSecureRequest(), path: "/", maxAge: 3600 });
  return NextResponse.redirect(new URL(safe, req.url), { headers: { "Cache-Control": "no-store" } });
}
