import "server-only";
import { esc } from "@/lib/email";

/**
 * HTML emails: table layout and inline styles so they render the same in
 * Gmail, Outlook and Apple Mail. Every submitted value is escaped. Each
 * message also has a plain-text version.
 */

const C = {
  ink: "#0b0c0e",
  paper: "#f6f5f1",
  line: "#e2dfd7",
  muted: "#54585f",
  accent: "#3cc8da",
  accentInk: "#0b6f80",
  white: "#ffffff",
};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif";

export type Row = [label: string, value: string | undefined | null];
export interface Block {
  title: string;
  body: string;
}

const nl2br = (s: string) => esc(s).replace(/\r?\n/g, "<br>");
const present = (rows: Row[]) => rows.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "") as [string, string][];

function shell(opts: { preheader: string; badge?: string; lang?: string; body: string; footer: string }): string {
  return `<!doctype html>
<html lang="${opts.lang ?? "en"}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>ANLYTICS</title></head>
<body style="margin:0;padding:0;background:${C.paper};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(opts.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:${C.white};border:1px solid ${C.line};border-radius:12px;">
<tr><td style="padding:22px 28px;background:${C.ink};border-radius:12px 12px 0 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="font-family:${FONT};font-size:15px;font-weight:700;letter-spacing:3px;color:${C.white};">ANLYTICS</td>
${opts.badge ? `<td align="right" style="font-family:${FONT};font-size:12px;color:${C.accent};">${esc(opts.badge)}</td>` : ""}
</tr></table>
</td></tr>
<tr><td style="padding:28px;font-family:${FONT};color:${C.ink};">${opts.body}</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid ${C.line};font-family:${FONT};font-size:12px;line-height:18px;color:${C.muted};">${opts.footer}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function table(rows: [string, string][]): string {
  if (!rows.length) return "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 4px;border-collapse:collapse;">${rows
    .map(
      ([k, v]) =>
        `<tr><td valign="top" style="padding:9px 12px 9px 0;border-top:1px solid ${C.line};width:34%;font-size:13px;color:${C.muted};">${esc(k)}</td><td valign="top" style="padding:9px 0;border-top:1px solid ${C.line};font-size:14px;color:${C.ink};">${nl2br(v)}</td></tr>`
    )
    .join("")}</table>`;
}

function blocks(list: Block[]): string {
  return list
    .filter((b) => b.body.trim())
    .map(
      (b) =>
        `<p style="margin:22px 0 8px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">${esc(b.title)}</p><div style="padding:14px 16px;background:${C.paper};border-radius:8px;font-size:14.5px;line-height:22px;color:${C.ink};">${nl2br(b.body)}</div>`
    )
    .join("");
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 0;"><tr><td style="background:${C.ink};border-radius:8px;"><a href="${esc(href)}" style="display:inline-block;padding:11px 18px;font-family:${FONT};font-size:14px;font-weight:600;color:${C.white};text-decoration:none;">${esc(label)}</a></td></tr></table>`;
}

const textRows = (rows: [string, string][]) => rows.map(([k, v]) => `${k}: ${v}`).join("\n");
const textBlocks = (list: Block[]) =>
  list
    .filter((b) => b.body.trim())
    .map((b) => `${b.title}\n${b.body}`)
    .join("\n\n");

/** Notification to the team: who, which company, what they need, and a one-click reply. */
export function internalEmail(n: {
  label: string;
  headline: string;
  rows: Row[];
  blocks: Block[];
  ref: string;
  receivedAt: Date;
  replyTo?: { email: string; name?: string };
  replySubject: string;
  meta: Row[];
}): { html: string; text: string } {
  const rows = present(n.rows);
  const meta = present([["Reference", n.ref], ["Received", formatTime(n.receivedAt)], ...n.meta]);
  const reply = n.replyTo
    ? button(`mailto:${n.replyTo.email}?subject=${encodeURIComponent(n.replySubject)}`, `Reply to ${n.replyTo.name || n.replyTo.email}`)
    : "";
  const body = `<p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.accentInk};">${esc(n.label)}</p>
<h1 style="margin:8px 0 0;font-size:22px;line-height:29px;font-weight:650;color:${C.ink};">${esc(n.headline)}</h1>
${table(rows)}${blocks(n.blocks)}${reply}`;
  const footer = `${meta.map(([k, v]) => `${esc(k)}: ${esc(v)}`).join("<br>")}${n.replyTo ? `<br>Replying to this email goes to ${esc(n.replyTo.email)}.` : ""}`;
  const html = shell({ preheader: n.headline, badge: n.label, body, footer });
  const text = [n.label, n.headline, "", textRows(rows), "", textBlocks(n.blocks), "", textRows(meta)].join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { html, text };
}

/** Confirmation to the person who wrote in, in their language. */
export function confirmationEmail(c: {
  lang: "en" | "az";
  greeting: string;
  intro: string;
  next: string;
  refLabel: string;
  ref: string;
  summaryTitle: string;
  rows: Row[];
  blocks: Block[];
  footer: string;
  siteUrl: string;
}): { html: string; text: string } {
  const rows = present(c.rows);
  const body = `<h1 style="margin:0;font-size:22px;line-height:29px;font-weight:650;">${esc(c.greeting)}</h1>
<p style="margin:14px 0 0;font-size:15px;line-height:23px;">${esc(c.intro)}</p>
<p style="margin:10px 0 0;font-size:15px;line-height:23px;">${esc(c.next)}</p>
<p style="margin:18px 0 0;font-size:13px;color:${C.muted};">${esc(c.refLabel)}: <strong style="color:${C.ink};">${esc(c.ref)}</strong></p>
<p style="margin:26px 0 0;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">${esc(c.summaryTitle)}</p>
${table(rows)}${blocks(c.blocks)}`;
  const footer = `${esc(c.footer)}<br><a href="${esc(c.siteUrl)}" style="color:${C.accentInk};">${esc(c.siteUrl.replace(/^https?:\/\//, ""))}</a>`;
  const html = shell({ preheader: c.intro, lang: c.lang, body, footer });
  const text = [c.greeting, "", c.intro, c.next, "", `${c.refLabel}: ${c.ref}`, "", c.summaryTitle, textRows(rows), "", textBlocks(c.blocks), "", c.footer, c.siteUrl]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { html, text };
}

/** Portal sign-in link. */
export function signInEmail(t: { lang: "en" | "az"; subject: string; greeting: string; body: string; button: string; footer: string; url: string }): { html: string; text: string } {
  const body = `<h1 style="margin:0;font-size:20px;line-height:27px;font-weight:650;">${esc(t.greeting)}</h1>
<p style="margin:14px 0 0;font-size:15px;line-height:23px;">${esc(t.body)}</p>
${button(t.url, t.button)}
<p style="margin:20px 0 0;font-size:12.5px;line-height:19px;color:${C.muted};word-break:break-all;">${esc(t.url)}</p>`;
  const html = shell({ preheader: t.body, lang: t.lang, body, footer: esc(t.footer) });
  const text = `${t.greeting}\n\n${t.body}\n\n${t.url}\n\n${t.footer}`;
  return { html, text };
}

/** Baku time, which is where the team works, plus UTC for the record. */
export function formatTime(d: Date): string {
  const baku = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Baku", dateStyle: "medium", timeStyle: "short" }).format(d);
  return `${baku} (Baku), ${d.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
