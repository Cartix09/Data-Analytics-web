import "server-only";
import type { EventPayload } from "./events";

/**
 * Where campaign events go. On this site version there is no database, so
 * each event is one structured log line (visible in the Worker's logs when
 * Workers Logs is enabled). The admin platform stores daily counts instead.
 */
export async function recordEvent(e: EventPayload): Promise<void> {
  console.info(
    JSON.stringify({
      bootcamp_event: e.e,
      detail: e.d,
      locale: e.l,
      utm_source: e.s,
      utm_medium: e.m,
      utm_campaign: e.c,
      utm_content: e.x,
      day: new Date().toISOString().slice(0, 10),
    })
  );
}
