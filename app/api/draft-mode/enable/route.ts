import { defineEnableDraftMode } from "next-sanity/draft-mode";
import { previewClient } from "@/lib/sanity/client";

/**
 * Called by the Sanity Presentation tool (Studio > Presentation). Sanity
 * checks its one-time secret before draft mode is switched on, so nobody can
 * turn on preview without being signed in to the Studio. Needs
 * SANITY_API_READ_TOKEN (Viewer); without it preview is simply unavailable.
 */
const handler = previewClient ? defineEnableDraftMode({ client: previewClient }) : null;

export async function GET(req: Request) {
  if (!handler) return new Response("Preview is not configured.", { status: 404 });
  return handler.GET(req);
}
