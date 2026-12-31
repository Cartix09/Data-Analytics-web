"use client";

import { useEffect } from "react";
import type { BcLocale } from "@/content/bootcamp/types";
import { captureAttribution, setTrackLocale, track } from "@/lib/bootcamp/track";

let counted = "";

/** Reads the UTM parameters on arrival and counts one page view. */
export function Tracker({ locale }: { locale: BcLocale }) {
  useEffect(() => {
    setTrackLocale(locale);
    captureAttribution();
    // One view per page load, also under React's development double effects.
    const key = `${locale}:${performance.timeOrigin}`;
    if (counted === key) return;
    counted = key;
    track("view");
  }, [locale]);
  return null;
}
