"use client";

import type { BcLocale } from "@/content/bootcamp/types";
import type { Attribution, BootcampEvent } from "./events";

/**
 * Campaign attribution and anonymous event counts for /bootcamp.
 *
 * UTM parameters are read once on arrival, kept in sessionStorage for this
 * tab only (no cookie) and removed from the address bar, so a copied link
 * does not carry them on. Events go to /api/bootcamp/event with
 * navigator.sendBeacon. Browsers that send Global Privacy Control or Do Not
 * Track send nothing.
 */

const KEY = "anl_bc_attr";
const UTM = ["source", "medium", "campaign", "content", "term"] as const;

const clean = (v: string | null) =>
  v
    ? v
        .trim()
        .toLowerCase()
        .replace(/[^\w .:/@+-]+/gu, "-")
        .slice(0, 80) || undefined
    : undefined;

export function captureAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  const url = new URL(window.location.href);
  const found: Attribution = {};
  for (const k of UTM) {
    const v = clean(url.searchParams.get(`utm_${k}`));
    if (v) found[k] = v;
  }
  // A plain ?ref=instagram also counts as a source, for hand-written links.
  if (!found.source) {
    const ref = clean(url.searchParams.get("ref"));
    if (ref) found.source = ref;
  }
  try {
    if (Object.keys(found).length) {
      sessionStorage.setItem(KEY, JSON.stringify(found));
      for (const k of UTM) url.searchParams.delete(`utm_${k}`);
      url.searchParams.delete("ref");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      return found;
    }
    const saved = sessionStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as Attribution) : {};
  } catch {
    return found;
  }
}

export function getAttribution(): Attribution {
  try {
    const saved = typeof window !== "undefined" ? sessionStorage.getItem(KEY) : null;
    return saved ? (JSON.parse(saved) as Attribution) : {};
  } catch {
    return {};
  }
}

/** "instagram / bio", for the optional last line of a pre-filled message. */
export function sourceLabel(a: Attribution = getAttribution()): string | undefined {
  return a.source ? [a.source, a.medium].filter(Boolean).join(" / ") : undefined;
}

function optedOut(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.globalPrivacyControl === true || n.doNotTrack === "1";
}

let locale: BcLocale = "az";
export const setTrackLocale = (l: BcLocale) => {
  locale = l;
};

export function track(event: BootcampEvent, detail?: string | number) {
  if (typeof window === "undefined" || optedOut()) return;
  const a = getAttribution();
  const body = JSON.stringify({
    e: event,
    d: detail === undefined ? undefined : String(detail).slice(0, 80),
    l: locale,
    s: a.source,
    m: a.medium,
    c: a.campaign,
    x: a.content,
  });
  try {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon?.("/api/bootcamp/event", blob)) return;
  } catch {
    // fall through to fetch
  }
  fetch("/api/bootcamp/event", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
}
