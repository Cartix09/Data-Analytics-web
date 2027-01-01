import { api } from "@/lib/server/api";
import { currentUser } from "@/lib/server/auth";
import { lessonAccess } from "@/lib/server/learning";
import { first } from "@/lib/server/db";
import { getMedia, readText } from "@/lib/server/media";
import { toWebVtt } from "@/lib/captions";

/** A video lesson's captions (WebVTT), after the same access check as the lesson. SRT files are converted. */
export const GET = api(async (_req: Request, { params }: { params: Promise<{ captionId: string }> }) => {
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const c = await first<{ lesson_id: string; media_id: string }>(`SELECT lesson_id, media_id FROM lesson_captions WHERE id = ?`, (await params).captionId);
  if (!c || !(await lessonAccess(user, c.lesson_id))) return new Response("Not found", { status: 404 });
  const m = await getMedia(c.media_id);
  if (!m || m.status !== "ready" || m.bucket !== "private") return new Response("Not found", { status: 404 });
  const text = await readText("private", m.storage_key, 2 * 1024 * 1024);
  if (text === null) return new Response("Not found", { status: 404 });
  return new Response(toWebVtt(text), {
    headers: { "Content-Type": "text/vtt; charset=utf-8", "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" },
  });
});
