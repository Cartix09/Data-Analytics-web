/**
 * Checks a website section before it is published, against its field
 * definitions in lib/cms/schema.ts. Pure, shared by the server (which
 * enforces it) and the editor (which shows the same messages early).
 *
 *  - errors block publishing: a required English text is empty, a text is
 *    too long, a link or email is malformed, or public copy contains an em
 *    or en dash (the house style uses commas, colons and full stops).
 *  - missingAz lists texts with English but no Azerbaijani version yet.
 *    Publishing is allowed; Azerbaijani visitors see the English text there.
 */
import type { Field, SectionDef } from "./schema";

export interface Issue {
  path: string;
  label: string;
  message: string;
}

type Obj = Record<string, unknown>;
const DASH_RE = /[\u2013\u2014]/;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const loc = (v: unknown, lang: "en" | "az") => (isObj(v) ? v[lang] : undefined);

/** An https link whose host is one of the given hosts or a subdomain of one. */
export function hostAllowed(url: string, hosts: string[]): boolean {
  try {
    const u = new URL(url);
    const h = u.hostname.toLowerCase();
    return u.protocol === "https:" && hosts.some((x) => h === x || h.endsWith(`.${x}`));
  } catch {
    return false;
  }
}

/** International phone number: optional +, digits and the usual separators, 8 to 15 digits. */
export function isPhone(s: string): boolean {
  if (!/^\+?[\d\s().-]+$/.test(s)) return false;
  const digits = s.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 && !digits.startsWith("0");
}

export function validateSection(def: SectionDef, data: Obj, opts: { dashes?: boolean } = {}): { errors: Issue[]; missingAz: Issue[]; translated: number; translatable: number } {
  // Long dashes are checked in public copy only (not in private lesson text).
  const DASH = opts.dashes === false ? /(?!)/ : DASH_RE;
  const errors: Issue[] = [];
  const missingAz: Issue[] = [];
  let translated = 0;
  let translatable = 0;

  const walk = (fields: Field[], value: Obj, path: string, trail: string) => {
    for (const f of fields) {
      const p = path ? `${path}.${f.name}` : f.name;
      const label = trail ? `${trail} › ${f.label}` : f.label;
      const v = value?.[f.name];
      switch (f.kind) {
        case "text": {
          if (f.localized === false) {
            const s = str(v);
            if (f.required && !s.trim()) errors.push({ path: p, label, message: "Required." });
            if (f.max && s.length > f.max) errors.push({ path: p, label, message: `At most ${f.max} characters (now ${s.length}).` });
            if (DASH.test(s)) errors.push({ path: p, label, message: "Replace the long dash (— or –) with a comma, colon or full stop." });
            break;
          }
          const en = str(loc(v, "en"));
          const az = str(loc(v, "az"));
          if (f.required && !en.trim()) errors.push({ path: `${p}.en`, label: `${label} (English)`, message: "Required." });
          for (const [lang, s] of [["en", en], ["az", az]] as const) {
            if (f.max && s.length > f.max) errors.push({ path: `${p}.${lang}`, label: `${label} (${lang === "en" ? "English" : "Azerbaijani"})`, message: `At most ${f.max} characters (now ${s.length}).` });
            if (DASH.test(s)) errors.push({ path: `${p}.${lang}`, label: `${label} (${lang === "en" ? "English" : "Azerbaijani"})`, message: "Replace the long dash (— or –) with a comma, colon or full stop." });
          }
          if (en.trim()) {
            translatable++;
            if (az.trim()) translated++;
            else missingAz.push({ path: `${p}.az`, label, message: "No Azerbaijani text yet." });
          }
          break;
        }
        case "list": {
          const en = loc(v, "en");
          const az = loc(v, "az");
          const enList = Array.isArray(en) ? (en as unknown[]).map(str).filter(Boolean) : [];
          const azList = Array.isArray(az) ? (az as unknown[]).map(str).filter(Boolean) : [];
          if ([...enList, ...azList].some((s) => DASH.test(s))) errors.push({ path: p, label, message: "Replace the long dash (— or –) with a comma, colon or full stop." });
          if (enList.length) {
            translatable++;
            if (azList.length) translated++;
            else missingAz.push({ path: `${p}.az`, label, message: "No Azerbaijani list yet." });
          }
          break;
        }
        case "url": {
          const s = str(v).trim();
          if (s && !/^(https?:\/\/[^\s]+|\/[^\s]*|mailto:[^\s]+)$/.test(s)) errors.push({ path: p, label, message: "Use a full link starting with https://" });
          else if (s && f.hosts && !hostAllowed(s, f.hosts)) errors.push({ path: p, label, message: f.hostsMessage ?? `Use a link on ${f.hosts.join(" or ")}.` });
          break;
        }
        case "phone": {
          const s = str(v).trim();
          if (s && !isPhone(s)) errors.push({ path: p, label, message: "Use the full international number with the country code, for example +48 123 456 789." });
          break;
        }
        case "email": {
          const s = str(v).trim();
          if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) errors.push({ path: p, label, message: "Not a valid email address." });
          break;
        }
        case "select":
          if (f.required && !str(v)) errors.push({ path: p, label, message: "Choose an option." });
          break;
        case "group":
          walk(f.fields, isObj(v) ? v : {}, p, label);
          break;
        case "items": {
          const list = Array.isArray(v) ? (v as Obj[]) : [];
          list.forEach((item, i) => {
            const title = str(loc(item?.[f.titleField], "en")) || str(item?.[f.titleField]) || `${f.itemLabel} ${i + 1}`;
            walk(f.fields, isObj(item) ? item : {}, `${p}.${i}`, `${f.label} › ${title.slice(0, 40)}`);
          });
          break;
        }
        default:
          break;
      }
    }
  };
  walk(def.fields, data, "", "");
  return { errors, missingAz, translated, translatable };
}
