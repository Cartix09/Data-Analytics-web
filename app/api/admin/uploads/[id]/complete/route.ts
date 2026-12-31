import { NextResponse } from "next/server";
import { api } from "@/lib/server/api";
import { assertSameOrigin, requirePermission } from "@/lib/server/auth";
import { assertOwnUpload, completeUpload } from "@/lib/server/media";
import { audit } from "@/lib/server/audit";

export const POST = api(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const user = await requirePermission("media.manage");
  const { id } = await params;
  await assertOwnUpload(id, user.id);
  const media = await completeUpload(id);
  if (media) await audit(user, { action: "media.uploaded", entityType: "media", entityId: media.id, summary: `Uploaded ${media.filename} (${media.bucket})`, detail: { size: media.size, kind: media.kind } });
  return NextResponse.json({ ok: true, media: media && { id: media.id, filename: media.filename, kind: media.kind, bucket: media.bucket, size: media.size, width: media.width, height: media.height, storageKey: media.bucket === "public" ? media.storage_key : undefined } });
});
