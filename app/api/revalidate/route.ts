import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { parseBody } from "next-sanity/webhook";

/**
 * Sanity webhook: Studio publish -> this route -> cached content refreshed.
 * Configure in sanity.io/manage > API > Webhooks with the URL
 * https://<site>/api/revalidate, a projection of {_type}, and the secret in
 * SANITY_REVALIDATE_SECRET. Without the webhook, content still refreshes
 * within 60 seconds.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "not configured" }, { status: 503 });
  try {
    const { isValidSignature, body } = await parseBody<{ _type?: string }>(req, secret, true);
    if (!isValidSignature) return NextResponse.json({ ok: false, error: "invalid signature" }, { status: 401 });
    revalidateTag("sanity");
    return NextResponse.json({ ok: true, type: body?._type ?? null });
  } catch (err) {
    console.error("[revalidate]", (err as Error).message);
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
