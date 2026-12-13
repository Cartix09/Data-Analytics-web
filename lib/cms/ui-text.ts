/**
 * Interface text (buttons, page titles, SEO descriptions, footer, form
 * labels) lives in content/i18n. The admin panel's Translations area stores
 * edits as { en: { "path.to.text": "..." }, az: { ... } } in the "ui"
 * section, and they are applied here over the built-in dictionary. Only
 * existing text can be changed: unknown paths and non-text values are ignored.
 */
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import type { UiOverrides } from "./store";

type Tree = Record<string, unknown> | unknown[];

export function flattenText(tree: unknown, prefix = "", out: { path: string; value: string }[] = []) {
  if (typeof tree === "string") out.push({ path: prefix, value: tree });
  else if (Array.isArray(tree)) tree.forEach((v, i) => flattenText(v, prefix ? `${prefix}.${i}` : String(i), out));
  else if (tree && typeof tree === "object") for (const [k, v] of Object.entries(tree)) flattenText(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}

export function textAt(tree: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined), tree);
}

/** Placeholders such as {name} or {count} that a translation must keep. */
export const placeholdersIn = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join(",");

export function applyUiOverrides(dict: Dictionary, ui: UiOverrides | null | undefined, locale: Locale): Dictionary {
  const edits = ui?.[locale];
  if (!edits || !Object.keys(edits).length) return dict;
  const copy = structuredClone(dict) as unknown as Tree;
  for (const [path, value] of Object.entries(edits)) {
    if (typeof value !== "string" || !value.trim()) continue;
    const keys = path.split(".");
    const last = keys.pop()!;
    const parent = keys.reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined), copy);
    if (!parent || typeof parent !== "object") continue;
    const current = (parent as Record<string, unknown>)[last];
    if (typeof current !== "string" || placeholdersIn(current) !== placeholdersIn(value)) continue;
    (parent as Record<string, unknown>)[last] = value;
  }
  return copy as unknown as Dictionary;
}
