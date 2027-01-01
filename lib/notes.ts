/** Study notes: limits and the [mm:ss] timestamps students can add while watching. */
export const NOTE_MAX = 20_000;

export const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};

/** Splits a note into text and [mm:ss] / [h:mm:ss] timestamps, so timestamps can link to that moment. */
export function noteParts(body: string): ({ text: string } | { at: number; label: string })[] {
  const out: ({ text: string } | { at: number; label: string })[] = [];
  const re = /\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\]/g;
  let last = 0;
  for (const m of body.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: body.slice(last, i) });
    out.push({ at: Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), label: m[0].slice(1, -1) });
    last = i + m[0].length;
  }
  if (last < body.length) out.push({ text: body.slice(last) });
  return out;
}
