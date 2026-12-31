/** "1 200,50" or "1200.5" in major units to minor units (cents, qəpik). Null when it is not an amount. */
export function parseAmount(raw: string): number | null {
  const s = raw.replace(/[\s\u00a0']/g, "");
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(/[.,]/);
  const n = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(n) && n <= 100_000_000_00 ? n : null;
}
