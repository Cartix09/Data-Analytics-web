import "server-only";
import { hasDb, run } from "@/lib/server/db";
import type { EventPayload } from "./events";

/** The campaign whose events these are (the key in campaign_events). */
export const CAMPAIGN = "bootcamp-2027";

/** Today in Baku (UTC+4, no daylight saving), the calendar the offer uses too. */
export const bakuDay = (d = new Date()) => new Date(d.getTime() + 4 * 3_600_000).toISOString().slice(0, 10);

/** Campaign sources are counted case-insensitively ("Instagram" and "instagram" are one source). */
const norm = (v: string | undefined) => (v ?? "").trim().toLowerCase().slice(0, 80);

/**
 * Counts one campaign event: adds 1 to the day's row for this event and
 * source in campaign_events. Nothing about the visitor is stored. Without
 * a database (the standalone site) the event is one structured log line.
 */
export async function recordEvent(e: EventPayload): Promise<void> {
  const row = {
    day: bakuDay(),
    event: e.e,
    detail: norm(e.d),
    locale: e.l ?? "",
    source: norm(e.s),
    medium: norm(e.m),
    campaign: norm(e.c),
    content: norm(e.x),
  };
  if (hasDb()) {
    try {
      await run(
        `INSERT INTO campaign_events (campaign, day, event, detail, locale, source, medium, utm_campaign, content, count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
         ON CONFLICT (campaign, day, event, detail, locale, source, medium, utm_campaign, content) DO UPDATE SET count = count + 1`,
        CAMPAIGN, row.day, row.event, row.detail, row.locale, row.source, row.medium, row.campaign, row.content
      );
      return;
    } catch (err) {
      // Reported, not hidden: the count is missing from the admin panel, the line below keeps it in the logs.
      console.error("[bootcamp] Could not store a campaign event:", (err as Error).message);
    }
  }
  console.info(JSON.stringify({ bootcamp_event: row.event, detail: row.detail, locale: row.locale, utm_source: row.source, utm_medium: row.medium, utm_campaign: row.campaign, utm_content: row.content, day: row.day }));
}
