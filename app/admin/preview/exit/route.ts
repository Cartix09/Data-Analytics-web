import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PREVIEW_COOKIE } from "@/lib/cms/store";

export async function GET(req: Request) {
  (await cookies()).delete(PREVIEW_COOKIE);
  const back = req.headers.get("referer");
  let target = "/";
  try {
    const u = back ? new URL(back) : null;
    if (u && u.host === new URL(req.url).host && !u.pathname.startsWith("/admin")) target = u.pathname;
  } catch {}
  return NextResponse.redirect(new URL(target, req.url), { headers: { "Cache-Control": "no-store" } });
}
