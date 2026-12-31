import { EventSchema } from "@/lib/bootcamp/events";
import { recordEvent } from "@/lib/bootcamp/record";
import { getBootcamp } from "@/lib/bootcamp/get";
import { clientIp } from "@/lib/server/rate-limit";

/**
 * Anonymous campaign events from /bootcamp (see lib/bootcamp/events.ts).
 * Same-site requests only, a small body, a per-address rate limit; the IP
 * address is used for the rate limit and never stored.
 *
 * The limit is kept in this Worker instance's memory, not in D1: an event
 * then costs one database write (its count), not two, which keeps a busy
 * campaign well inside D1's free daily write allowance.
 */
const EVENTS_PER_MINUTE = 300;
const windows = new Map<string, { start: number; count: number }>();

function underLimit(ip: string): boolean {
  const now = Date.now();
  const start = now - (now % 60_000);
  if (windows.size > 5000) for (const [k, w] of windows) if (w.start < start) windows.delete(k);
  const w = windows.get(ip);
  if (!w || w.start !== start) {
    windows.set(ip, { start, count: 1 });
    return true;
  }
  w.count++;
  return w.count <= EVENTS_PER_MINUTE;
}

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
  if (!underLimit(clientIp(req.headers))) return new Response(null, { status: 204 });

  const text = await req.text();
  if (text.length > 2000) return new Response(null, { status: 413 });
  // An empty beacon carries nothing to count (some browser and test tools
  // send one now and then); answering 204 keeps it out of the console.
  if (!text.trim()) return new Response(null, { status: 204 });
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = EventSchema.safeParse(json);
  if (!parsed.success) return new Response(null, { status: 400 });

  // A draft is seen only by staff checking it: those visits are not campaign traffic.
  if ((await getBootcamp("az")).preview) return new Response(null, { status: 204 });
  await recordEvent(parsed.data);
  return new Response(null, { status: 204 });
}
