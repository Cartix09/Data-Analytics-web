import { api } from "@/lib/server/api";
import { currentUser } from "@/lib/server/auth";
import { lessonAccess } from "@/lib/server/learning";
import { getMedia, serveObject } from "@/lib/server/media";
import { streamDriveFile } from "@/lib/server/drive-api";

/**
 * A lesson's video for the website's own player, streamed with Range
 * support from private storage (R2) or, for Drive lessons set to play on
 * the website, from Google Drive through the server. Access is checked on
 * every request (each seek is a request), so revoking a module stops
 * playback at the next range. This protects against link sharing; it is not
 * DRM and cannot prevent screen recording.
 */
export const GET = api(async (req: Request, { params }: { params: Promise<{ lessonId: string }> }) => {
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const lesson = await lessonAccess(user, (await params).lessonId);
  if (!lesson || lesson.type !== "video") return new Response("Not found", { status: 404 });
  if (lesson.video_provider === "gdrive") {
    if (lesson.video_delivery !== "stream" || !lesson.video_ref) return new Response("Not found", { status: 404 });
    return streamDriveFile(lesson.video_ref, req);
  }
  // Uploads, and lessons saved before video sources existed.
  if (!lesson.video_media_id || (lesson.video_provider !== "r2" && lesson.video_provider !== "none" && lesson.video_provider)) return new Response("Not found", { status: 404 });
  const m = await getMedia(lesson.video_media_id);
  if (!m || m.status !== "ready" || m.bucket !== "private") return new Response("Not found", { status: 404 });
  return serveObject("private", m.storage_key, req, { contentType: m.content_type });
});
