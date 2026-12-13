import { api } from "@/lib/server/api";
import { currentUser } from "@/lib/server/auth";
import { lessonAccess } from "@/lib/server/learning";
import { getMedia, serveObject } from "@/lib/server/media";

/**
 * A lesson's private video, streamed with Range support. Access is checked
 * on every request (each seek is a request), so revoking a module stops
 * playback at the next range. This protects against link sharing; it is not
 * DRM and cannot prevent screen recording.
 */
export const GET = api(async (req: Request, { params }: { params: Promise<{ lessonId: string }> }) => {
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const lesson = await lessonAccess(user, (await params).lessonId);
  if (!lesson?.video_media_id) return new Response("Not found", { status: 404 });
  const m = await getMedia(lesson.video_media_id);
  if (!m || m.status !== "ready" || m.bucket !== "private") return new Response("Not found", { status: 404 });
  return serveObject("private", m.storage_key, req, { contentType: m.content_type });
});
