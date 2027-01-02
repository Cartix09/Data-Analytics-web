import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { requireStaffPage } from "@/lib/server/auth";
import { EVENT_LABELS, RANGES, campaignAnalytics, type RangeKey } from "@/lib/server/bootcamp-admin";
import { BootcampNav } from "@/components/admin/bootcamp/BootcampNav";
import { Card, PageHeader, Table, Td, Th } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Bootcamp analytics" };

const PLACES: Record<string, string> = {
  header: "Top bar",
  hero: "First screen",
  quiz: "Quiz result",
  programme: "Programme",
  pricing: "Offer box",
  final: "Final call",
  ps: "P.S. line",
  sticky: "Phone bar",
};
const INTENTS: Record<string, string> = { join: "join", free: "free module", modules: "single modules" };

const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "0%");

export default async function BootcampAnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireStaffPage("content.edit");
  const sp = await searchParams;
  const range: RangeKey = sp.range && sp.range in RANGES ? (sp.range as RangeKey) : "30";
  const a = await campaignAnalytics(range);
  const t = (k: string) => a.total[k] ?? 0;
  const contacts = t("whatsapp_click") + t("instagram_click") + a.storedApplications;
  const maxDay = Math.max(1, ...a.series.map((d) => d.view ?? 0));
  const empty = !Object.keys(a.total).length;

  const tiles: [string, number, string?][] = [
    [EVENT_LABELS.view, t("view"), "Page loads. No cookies, so one person opening the page twice counts twice."],
    [EVENT_LABELS.cta_click, t("cta_click"), "Opened the registration panel"],
    [EVENT_LABELS.quiz_complete, t("quiz_complete")],
    [EVENT_LABELS.whatsapp_click, t("whatsapp_click")],
    [EVENT_LABELS.instagram_click, t("instagram_click")],
    [EVENT_LABELS.free_request, t("free_request"), "WhatsApp, Instagram or the form, asking for the free module"],
    [EVENT_LABELS.form_open, t("form_open")],
    ["Applications received", a.storedApplications, "Stored in Applications (the real count)"],
  ];
  const funnel: [string, number][] = [
    ["Visits", t("view")],
    ["Opened the registration panel", t("cta_click")],
    ["Wrote on WhatsApp or Instagram, or applied", contacts],
  ];
  const funnelMax = Math.max(1, ...funnel.map(([, n]) => n));

  return (
    <>
      <PageHeader
        crumbs={[{ href: "/admin/bootcamp", label: "Bootcamp 2027" }]}
        title="Analytics"
        description="What visitors do on /bootcamp, counted without cookies or personal data: each action adds one to a daily total. Days are Baku time. Visits by staff while the campaign was hidden are not counted."
      />
      <BootcampNav active="/admin/bootcamp/analytics" />

      <nav aria-label="Period" className="mb-6 inline-flex max-w-full overflow-x-auto rounded-md border border-line-strong bg-white p-0.5">
        {(Object.keys(RANGES) as RangeKey[]).map((k) => (
          <Link
            key={k}
            href={`/admin/bootcamp/analytics?range=${k}`}
            aria-current={range === k ? "page" : undefined}
            className={cn("h-8 shrink-0 whitespace-nowrap rounded px-3 text-[13px] font-medium leading-8 transition-colors", range === k ? "bg-ink text-fg-inverse" : "text-fg-muted hover:text-fg")}
          >
            {RANGES[k]}
          </Link>
        ))}
      </nav>
      <p className="-mt-3 mb-6 text-[13px] text-fg-subtle">
        {fmtDay(a.from)} to {fmtDay(a.to)}
      </p>

      {empty ? (
        <Card className="mb-6">
          <p className="text-[14px] text-fg-muted">
            No visits counted in this period yet. Counting starts when the campaign is live: share links with UTM tags (for example <code className="break-all rounded bg-paper px-1">?utm_source=instagram&amp;utm_medium=story</code>) to see where visitors come from.
          </p>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4" data-testid="bc-analytics-totals">
        {tiles.map(([label, n, hint]) => (
          <div key={label} className="bg-white p-5" data-metric={label}>
            <p className="text-[13px] text-fg-muted">{label}</p>
            <p className="tabular mt-1 text-[1.6rem] font-semibold leading-none">{n.toLocaleString("en-GB")}</p>
            {hint ? <p className="mt-2 text-[12px] leading-snug text-fg-subtle">{hint}</p> : null}
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card title="Visits per day">
          <div className="relative" role="img" aria-label={`Visits per day from ${fmtDay(a.from)} to ${fmtDay(a.to)}. Highest: ${maxDay}. The table below lists every day.`}>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 text-[11.5px] text-fg-subtle">
              <span className="tabular">{maxDay}</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="flex h-44 items-end gap-[2px] border-b border-line-strong pt-5">
              {a.series.map((d) => {
                const v = d.view ?? 0;
                return (
                  <div key={d.day} className="group relative flex h-full min-w-0 flex-1 items-end">
                    <div className={cn("w-full rounded-t-[3px]", v ? "bg-accent-ink" : "bg-transparent")} style={{ height: `${(v / maxDay) * 100}%`, minHeight: v ? 2 : 0 }} />
                    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[12px] text-fg-inverse shadow-lift group-hover:block">
                      {fmtDay(d.day)}: {v} {v === 1 ? "visit" : "visits"}
                      {d.stored ? `, ${d.stored} ${d.stored === 1 ? "application" : "applications"}` : ""}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 flex justify-between text-[11.5px] text-fg-subtle">
              <span>{fmtDay(a.from)}</span>
              <span>{fmtDay(a.to)}</span>
            </div>
          </div>
          <details className="mt-4 text-[13.5px]">
            <summary className="cursor-pointer font-medium text-accent-ink">Every day as a table</summary>
            <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-line">
              <Table>
                <thead>
                  <tr>
                    <Th>Day</Th>
                    <Th className="text-right">Visits</Th>
                    <Th className="text-right">Buttons</Th>
                    <Th className="text-right">WhatsApp</Th>
                    <Th className="text-right">Instagram</Th>
                    <Th className="text-right">Free module</Th>
                    <Th className="text-right">Applications</Th>
                  </tr>
                </thead>
                <tbody>
                  {[...a.series].reverse().map((d) => (
                    <tr key={d.day}>
                      <Td>{fmtDay(d.day)}</Td>
                      {[d.view, d.cta_click, d.whatsapp_click, d.instagram_click, d.free_request, d.stored].map((n, i) => (
                        <Td key={i} className="tabular text-right">
                          {n ?? 0}
                        </Td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </details>
        </Card>

        <Card title="From visit to contact" description="How many got to each step. Everyone who wrote on WhatsApp or Instagram is someone to reply to.">
          <ol className="space-y-4" data-testid="bc-analytics-funnel">
            {funnel.map(([label, n], i) => (
              <li key={label}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13.5px]">
                  <span>{label}</span>
                  <span className="tabular font-semibold">
                    {n.toLocaleString("en-GB")}
                    {i > 0 ? <span className="ml-1.5 font-normal text-fg-subtle">{pct(n, funnel[0][1])} of visits</span> : null}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-paper-2">
                  <div className="h-full rounded-full bg-accent-ink" style={{ width: `${(n / funnelMax) * 100}%`, minWidth: n ? 4 : 0 }} />
                </div>
              </li>
            ))}
          </ol>
          {a.locales.length ? (
            <p className="mt-6 border-t border-line pt-4 text-[13.5px] text-fg-muted">
              Visits by language:{" "}
              {a.locales
                .map((l) => `${l.locale === "en" ? "English" : l.locale === "az" ? "Azerbaijani" : "unknown"} ${l.n}`)
                .join(", ")}
              .
            </p>
          ) : null}
          {a.scores.length ? (
            <p className="mt-2 text-[13.5px] text-fg-muted">
              Quiz results: {a.scores.map((s) => `${s.detail || "?"} correct ${s.n}`).join(", ")}.
            </p>
          ) : null}
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card title="Where visitors come from" description="From the UTM tags on your links. Without tags a visit counts as direct or unknown." padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>Source / medium / campaign</Th>
                <Th className="text-right">Visits</Th>
                <Th className="text-right">Buttons</Th>
                <Th className="text-right">Wrote</Th>
                <Th className="text-right">Applied</Th>
              </tr>
            </thead>
            <tbody data-testid="bc-analytics-sources">
              {a.sources.length ? (
                a.sources.map((s) => (
                  <tr key={`${s.source}|${s.medium}|${s.utm_campaign}`}>
                    <Td>{[s.source, s.medium, s.utm_campaign].filter(Boolean).join(" / ") || "Direct or unknown"}</Td>
                    <Td className="tabular text-right">{s.views}</Td>
                    <Td className="tabular text-right">{s.buttons}</Td>
                    <Td className="tabular text-right">{s.contacts}</Td>
                    <Td className="tabular text-right">{s.applications}</Td>
                  </tr>
                ))
              ) : (
                <tr>
                  <Td className="text-fg-muted">Nothing yet.</Td>
                  <Td />
                  <Td />
                  <Td />
                  <Td />
                </tr>
              )}
            </tbody>
          </Table>
        </Card>
        <Card title="Which buttons people press" description="Every join, free-module and single-module button, by where it is on the page." padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>Button</Th>
                <Th className="text-right">Presses</Th>
              </tr>
            </thead>
            <tbody>
              {a.places.length ? (
                a.places.map((p) => {
                  const [place, intent] = p.detail.split(":");
                  return (
                    <tr key={p.detail}>
                      <Td>
                        {PLACES[place] ?? (place || "Unknown")}
                        {intent ? <span className="text-fg-subtle">, {INTENTS[intent] ?? intent}</span> : null}
                      </Td>
                      <Td className="tabular text-right">{p.n}</Td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <Td className="text-fg-muted">Nothing yet.</Td>
                  <Td />
                </tr>
              )}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
