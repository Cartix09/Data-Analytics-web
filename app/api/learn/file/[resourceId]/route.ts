import { api } from "@/lib/server/api";
import { currentUser } from "@/lib/server/auth";
import { resourceAccess } from "@/lib/server/learning";
import { getMedia, serveObject } from "@/lib/server/media";

/** A lesson download, after the same entitlement check as the lesson itself. */
export const GET = api(async (req: Request, { params }: { params: Promise<{ resourceId: string }> }) => {
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const mediaId = await resourceAccess(user, (await params).resourceId);
  if (!mediaId) return new Response("Not found", { status: 404 });
  const m = await getMedia(mediaId);
  if (!m || m.status !== "ready") return new Response("Not found", { status: 404 });
  return serveObject(m.bucket, m.storage_key, req, { filename: m.filename, download: true, contentType: m.content_type });
});
