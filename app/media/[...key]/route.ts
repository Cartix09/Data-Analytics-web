import { api } from "@/lib/server/api";
import { first } from "@/lib/server/db";
import { serveObject } from "@/lib/server/media";

/** Public website images from the media library (R2 bucket MEDIA). Keys are random and never reused, so files cache for a year. */
export const GET = api(async (req: Request, { params }: { params: Promise<{ key: string[] }> }) => {
  const key = (await params).key.map(decodeURIComponent).join("/");
  if (!/^img\/[0-9]{4}-[0-9]{2}\/[A-Za-z0-9_-]+\.[a-z0-9]+$/.test(key)) return new Response("Not found", { status: 404 });
  const m = await first<{ content_type: string }>(`SELECT content_type FROM media WHERE storage_key = ? AND bucket = 'public' AND status = 'ready'`, key);
  if (!m) return new Response("Not found", { status: 404 });
  return serveObject("public", key, req, { contentType: m.content_type });
});
