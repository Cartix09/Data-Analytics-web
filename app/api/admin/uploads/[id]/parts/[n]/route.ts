import { NextResponse } from "next/server";
import { api } from "@/lib/server/api";
import { assertSameOrigin, requirePermission } from "@/lib/server/auth";
import { assertOwnUpload, PART_SIZE, uploadPart, UploadError } from "@/lib/server/media";

/** One part of an upload (raw bytes, at most 10 MiB). */
export const PUT = api(async (req: Request, { params }: { params: Promise<{ id: string; n: string }> }) => {
  assertSameOrigin(req);
  const user = await requirePermission("media.manage");
  const { id, n } = await params;
  const upload = await assertOwnUpload(id, user.id);
  if (Number(req.headers.get("content-length") ?? 0) > PART_SIZE) throw new UploadError("Part too large.");
  const body = await req.arrayBuffer();
  if (body.byteLength > PART_SIZE) throw new UploadError("Part too large.");
  const res = await uploadPart(id, Number(n), body, upload);
  return NextResponse.json({ ok: true, ...res });
});
