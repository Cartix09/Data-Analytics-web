import { EventSchema } from "@/lib/bootcamp/events";
import { recordEvent } from "@/lib/bootcamp/record";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

/**
 * Anonymous campaign events from /bootcamp (see lib/bootcamp/events.ts).
 * Same-site requests only, a small body, a per-address rate limit; the IP
 * address is used for the rate limit and never stored.
 */
const EVENTS_PER_MINUTE = 300;

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "same-site") return new Response(null, { status: 403 });
  const origin = req.headers.get("origin");
  if (origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    let ok = false;
    try {
      ok = new URL(origin).host === host;
    } catch {
      ok = false;
    }
    if (!ok) return new Response(null, { status: 403 });
  }
  // Many phones share one carrier address, so the limit is generous. Past it
  // the event is dropped quietly: a beacon has no one to report an error to.
  if (!(await rateLimit(`bc-event:${clientIp(req.headers)}`, EVENTS_PER_MINUTE, 60_000))) return new Response(null, { status: 204 });

  const text = await req.text();
  if (text.length > 2000) return new Response(null, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = EventSchema.safeParse(json);
  if (!parsed.success) return new Response(null, { status: 400 });

  await recordEvent(parsed.data);
  return new Response(null, { status: 204 });
}
