import { NextResponse } from "next/server";
import { z } from "zod";
import { api } from "@/lib/server/api";
import { AccessDeniedError, assertSameOrigin, requirePermission } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { createUpload, UploadError } from "@/lib/server/media";
import { audit } from "@/lib/server/audit";

const Body = z.object({
  filename: z.string().min(1).max(300),
  size: z.number().int().positive(),
  bucket: z.enum(["public", "private"]),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

/** Starts an upload. The browser then sends the parts and calls complete. */
export const POST = api(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requirePermission("media.manage");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new UploadError("Missing file details.");
  // Course files (private) are for people who build courses, not website editors.
  if (parsed.data.bucket === "private" && !can(user.role, "courses.edit")) throw new AccessDeniedError();
  const res = await createUpload({ ...parsed.data, userId: user.id });
  await audit(user, { action: "media.upload_started", entityType: "media", entityId: res.id, summary: `Started uploading ${parsed.data.filename}` });
  return NextResponse.json({ ok: true, ...res });
});
