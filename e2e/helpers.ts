import type { BrowserContext, Page } from "@playwright/test";

export const PAGES = [
  "/",
  "/courses",
  "/courses/power-bi-pl-300",
  "/courses/sql-for-analysts",
  "/consulting",
  "/corporate-training",
  "/about",
  "/resources",
  "/contact",
  "/login",
  "/learn",
  "/legal/privacy",
  "/legal/terms",
] as const;

export async function setLocale(context: BrowserContext, baseURL: string, locale: "en" | "az") {
  await context.addCookies([{ name: "anlytics_locale", value: locale, url: baseURL }]);
}

/** Console errors and uncaught exceptions, minus development-only noise. */
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (/webpack-hmr|__nextjs_original-stack-frame|Fast Refresh/i.test(text)) return;
    errors.push(`console: ${text.slice(0, 300)}`);
  });
  return errors;
}

/** Step through the page so every scroll-revealed block gets its chance to enter. */
export async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.round(window.innerHeight * 0.7));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      await new Promise((r) => setTimeout(r, 70));
    }
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" as ScrollBehavior });
  });
  await page.waitForTimeout(900);
}

export type Audit = {
  offscreen: string[];
  pending: number;
  dashes: string[];
  misaligned: string[];
  english: string[];
  clipped: string[];
};

/** Runs inside the page. Must stay self-contained (serialised by Playwright). */
export function auditPage(locale: "en" | "az"): Audit {
  const vw = document.documentElement.clientWidth;
  const label = (el: Element) => {
    const id = el.id ? `#${el.id}` : "";
    const cls = typeof el.className === "string" ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}` : "";
    const text = (el.textContent || "").trim().slice(0, 40);
    return `${el.tagName.toLowerCase()}${id}${cls} "${text}"`;
  };
  const isShown = (el: Element) => {
    if (el.closest("[inert],[aria-hidden='true'],.sr-only")) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const clippedByAncestor = (el: Element) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const o = getComputedStyle(p);
      if (/(hidden|clip|auto|scroll)/.test(o.overflowX)) return true;
    }
    return false;
  };

  // 1. Anything that sticks out of the viewport horizontally (body clips overflow, so scrollWidth would lie).
  const offscreen: string[] = [];
  for (const el of Array.from(document.body.querySelectorAll("*"))) {
    if (!isShown(el)) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !clippedByAncestor(el)) offscreen.push(`${label(el)} [${Math.round(r.left)}..${Math.round(r.right)} of ${vw}]`);
  }

  // 2. Scroll-reveal must never leave content hidden.
  const pending = document.querySelectorAll('[data-rv="pending"]').length;

  // 3. No em or en dashes in human-readable copy, title or description.
  const text = document.body.innerText;
  const dashes: string[] = [];
  for (const m of text.matchAll(/.{0,30}[–—].{0,30}/g)) dashes.push(m[0]);
  const meta = `${document.title} ${document.querySelector('meta[name="description"]')?.getAttribute("content") ?? ""}`;
  if (/[–—]/.test(meta)) dashes.push(`meta: ${meta}`);

  // 4. Cards on shared subgrid rows: matching rows start at the same y in every card of a visual row.
  const misaligned: string[] = [];
  const cards = Array.from(document.querySelectorAll(".subgrid-card")).filter(isShown);
  const byParent = new Map<Element, Element[]>();
  for (const c of cards) {
    const k = c.parentElement!;
    byParent.set(k, [...(byParent.get(k) ?? []), c]);
  }
  for (const group of byParent.values()) {
    const rows = new Map<number, Element[]>();
    for (const c of group) {
      const top = Math.round(c.getBoundingClientRect().top);
      const key = [...rows.keys()].find((t) => Math.abs(t - top) < 4) ?? top;
      rows.set(key, [...(rows.get(key) ?? []), c]);
    }
    for (const row of rows.values()) {
      if (row.length < 2) continue;
      const tracks = row.map((c) => {
        let inner: Element = c;
        while (inner.children.length === 1 && getComputedStyle(inner.children[0]).display === "grid") inner = inner.children[0];
        return Array.from(inner.children).map((ch) => ch.getBoundingClientRect().top);
      });
      const n = Math.min(...tracks.map((t) => t.length));
      for (let i = 0; i < n; i++) {
        const tops = tracks.map((t) => t[i]);
        if (Math.max(...tops) - Math.min(...tops) > 1.5) misaligned.push(`${label(row[0])} row ${i + 1}: ${tops.map(Math.round).join(", ")}`);
      }
    }
  }

  // 5. AZ pages: common English function words mean an untranslated string slipped through.
  const english: string[] = [];
  if (locale === "az") {
    // Letter-aware boundaries: JS \b treats "ğ" or "ı" as a boundary, so "qadağandır" would match "and".
    const words = "the|and|with|your|our|you|this|that|from|will|are|learn more|view|read more|book a";
    const re = new RegExp(`.{0,25}(?<!\\p{L})(${words})(?!\\p{L}).{0,25}`, "giu");
    const clean = text.replace(/Procter & Gamble|Power (BI|Automate|Query)|Microsoft|Excel|Teams|LinkedIn|YouTube|Instagram|ANLYTICS/g, "");
    for (const m of clean.matchAll(re)) english.push(m[0]);
  }

  // 6. Text cut off by its own box (fixed heights clipping long AZ strings). Single-line truncation is excluded.
  const clipped: string[] = [];
  for (const el of Array.from(document.body.querySelectorAll("h1,h2,h3,h4,p,li,a,button,span,dd,dt,label"))) {
    if (!isShown(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow === "ellipsis" || cs.overflow === "visible") continue;
    const he = el as HTMLElement;
    if (he.scrollHeight > he.clientHeight + 2 && /(hidden|clip)/.test(cs.overflowY) && he.clientHeight > 0) clipped.push(label(el));
  }

  return { offscreen: offscreen.slice(0, 10), pending, dashes, misaligned, english: english.slice(0, 15), clipped: clipped.slice(0, 10) };
}
