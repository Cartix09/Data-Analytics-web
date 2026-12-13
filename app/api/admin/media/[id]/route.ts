import { api } from "@/lib/server/api";
import { currentUser } from "@/lib/server/auth";
import { can, isStaff } from "@/lib/auth/roles";
import { getMedia, serveObject } from "@/lib/server/media";

/** Lets the team preview any file in the library, including private course files. */
export const GET = api(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await currentUser();
  if (!user || !isStaff(user.role) || !(can(user.role, "media.manage") || can(user.role, "courses.view"))) return new Response("Not found", { status: 404 });
  const m = await getMedia((await params).id);
  if (!m || m.status !== "ready") return new Response("Not found", { status: 404 });
  if (m.bucket === "private" && !can(user.role, "courses.view")) return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.has("download");
  return serveObject(m.bucket, m.storage_key, req, { filename: m.filename, download, contentType: m.content_type });
});
