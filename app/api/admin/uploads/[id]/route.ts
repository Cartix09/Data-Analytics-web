import { NextResponse } from "next/server";
import { api } from "@/lib/server/api";
import { assertSameOrigin, requirePermission } from "@/lib/server/auth";
import { abortUpload, assertOwnUpload, uploadStatus } from "@/lib/server/media";

type Ctx = { params: Promise<{ id: string }> };

/** Which parts have arrived, so an interrupted upload can resume. */
export const GET = api(async (_req: Request, { params }: Ctx) => {
  const user = await requirePermission("media.manage");
  const { id } = await params;
  await assertOwnUpload(id, user.id);
  const status = await uploadStatus(id);
  if (!status) return NextResponse.json({ ok: false, error: "Upload not found." }, { status: 404 });
  return NextResponse.json({ ok: true, ...status });
});

export const DELETE = api(async (req: Request, { params }: Ctx) => {
  assertSameOrigin(req);
  const user = await requirePermission("media.manage");
  const { id } = await params;
  await assertOwnUpload(id, user.id);
  await abortUpload(id);
  return NextResponse.json({ ok: true });
});
