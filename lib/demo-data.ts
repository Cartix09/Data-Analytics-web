/**
 * Deterministic, illustrative dashboard data.
 *
 * Seeded per (scenario, region) so the server render and the browser render
 * produce identical numbers (no hydration mismatch) and the same filter
 * always shows the same picture. Nothing here is client or company data.
 *
 * Every view has exactly 12 trend points (monthly for 12M, twice monthly
 * for 6M, weekly for 3M) and 5 category bars, so switching filters can
 * tween each value in place instead of re-drawing the chart.
 */

export type Scenario = "sales" | "supply" | "finance";
export type Period = "3m" | "6m" | "12m";
export type Region = "all" | "north" | "central" | "south";

export const SCENARIOS: Scenario[] = ["sales", "supply", "finance"];
export const PERIODS: Period[] = ["3m", "6m", "12m"];
export const REGIONS: Region[] = ["all", "north", "central", "south"];

export type Unit = "currency" | "percent" | "count" | "days";
export type KpiKey =
  | "revenue"
  | "margin"
  | "orders"
  | "aov"
  | "forecastAccuracy"
  | "onTime"
  | "stockCover"
  | "backorders"
  | "opex"
  | "cash"
  | "budgetVariance"
  | "dso";

export interface Kpi {
  key: KpiKey;
  unit: Unit;
  value: number;
  /** Change vs the same window last year: relative % for amounts, points for percentages. */
  delta: number;
  deltaIsPoints: boolean;
  /** True when a lower value is the better outcome (costs, days, backorders). */
  lowerIsBetter: boolean;
}

export interface View {
  scenario: Scenario;
  period: Period;
  region: Region;
  trendUnit: Unit;
  barUnit: Unit;
  /** Index into month labels for each point, plus the sub-period index. */
  labels: { month: number; sub: number }[];
  actual: number[];
  plan: number[];
  priorYear: number[];
  bars: number[];
  kpis: Kpi[];
}

/* ---------------------------------------------------------------- */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const round = (v: number, d = 1) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};

const REGION_SHARE: Record<Region, number> = { all: 1, north: 0.39, central: 0.34, south: 0.27 };

/** 52 weekly base values for a year, shaped per scenario. */
function weekly(scenario: Scenario, region: Region, series: "actual" | "plan" | "prior"): number[] {
  const rnd = mulberry32(hash(`${scenario}:${region}:${series}`));
  const shapeRnd = mulberry32(hash(`${scenario}:${region}:shape`));
  const phase = shapeRnd() * Math.PI * 2;
  const out: number[] = [];
  for (let w = 0; w < 52; w++) {
    const t = w / 51;
    const season = Math.sin(t * Math.PI * 2 + phase);
    const noise = rnd() - 0.5;
    if (scenario === "supply") {
      // Forecast accuracy, %.
      const base = series === "plan" ? 86 : series === "prior" ? 79 + t * 3 : 80 + t * 8;
      const amp = series === "plan" ? 0 : 2.2;
      out.push(base + season * amp + noise * (series === "plan" ? 0 : 3.2));
    } else {
      // Weekly amounts in thousands.
      const scale = (scenario === "sales" ? 240 : 150) * REGION_SHARE[region];
      const growth = series === "prior" ? 0.9 + t * 0.06 : series === "plan" ? 1 + t * 0.12 : 0.98 + t * 0.16;
      const amp = series === "plan" ? 0.04 : 0.09;
      const jitter = series === "plan" ? 0.01 : 0.07;
      out.push(scale * growth * (1 + season * amp + noise * jitter));
    }
  }
  return out;
}

const POINTS = 12;

/** Groups the last `weeks` weekly values into 12 points (sum or mean). */
function resample(values: number[], period: Period, mode: "sum" | "mean"): number[] {
  const weeks = period === "12m" ? 48 : period === "6m" ? 24 : 12;
  const slice = values.slice(values.length - weeks);
  const per = weeks / POINTS;
  return Array.from({ length: POINTS }, (_, i) => {
    const chunk = slice.slice(i * per, (i + 1) * per);
    const s = chunk.reduce((a, b) => a + b, 0);
    return mode === "sum" ? s : s / chunk.length;
  });
}

function labelsFor(period: Period): { month: number; sub: number }[] {
  // The illustrative year ends in December (month index 11).
  if (period === "12m") return Array.from({ length: 12 }, (_, i) => ({ month: i, sub: 0 }));
  if (period === "6m") return Array.from({ length: 12 }, (_, i) => ({ month: 6 + Math.floor(i / 2), sub: i % 2 }));
  return Array.from({ length: 12 }, (_, i) => ({ month: 9 + Math.floor(i / 4), sub: i % 4 }));
}

function barsFor(scenario: Scenario, region: Region, period: Period, total: number, mean: number): number[] {
  const rnd = mulberry32(hash(`${scenario}:${region}:${period}:bars`));
  if (scenario === "supply") {
    return Array.from({ length: 5 }, () => round(mean + (rnd() - 0.45) * 12, 1));
  }
  const weights = Array.from({ length: 5 }, (_, i) => (5 - i) * 0.6 + rnd() * 1.4);
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => round((w / sum) * total, 1));
}

export function getView(scenario: Scenario, period: Period, region: Region): View {
  const mode = scenario === "supply" ? "mean" : "sum";
  const actual = resample(weekly(scenario, region, "actual"), period, mode).map((v) => round(v));
  const plan = resample(weekly(scenario, region, "plan"), period, mode).map((v) => round(v));
  const priorYear = resample(weekly(scenario, region, "prior"), period, mode).map((v) => round(v));

  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const mean = (a: number[]) => sum(a) / a.length;
  const rel = (a: number, b: number) => round(((a - b) / b) * 100, 1);
  const k = mulberry32(hash(`${scenario}:${region}:${period}:kpi`));

  let kpis: Kpi[];
  let trendUnit: Unit;
  let barUnit: Unit;

  if (scenario === "sales") {
    trendUnit = "currency";
    barUnit = "currency";
    const revenue = sum(actual);
    const revenuePrior = sum(priorYear);
    const aov = 84 + k() * 9;
    const aovPrior = aov * (0.95 + k() * 0.04);
    const margin = 36 + k() * 4;
    kpis = [
      { key: "revenue", unit: "currency", value: round(revenue), delta: rel(revenue, revenuePrior), deltaIsPoints: false, lowerIsBetter: false },
      { key: "margin", unit: "percent", value: round(margin), delta: round((k() - 0.35) * 3, 1), deltaIsPoints: true, lowerIsBetter: false },
      {
        key: "orders",
        unit: "count",
        value: Math.round((revenue * 1000) / aov),
        delta: rel((revenue * 1000) / aov, (revenuePrior * 1000) / aovPrior),
        deltaIsPoints: false,
        lowerIsBetter: false,
      },
      { key: "aov", unit: "currency", value: round(aov / 1000, 4), delta: rel(aov, aovPrior), deltaIsPoints: false, lowerIsBetter: false },
    ];
  } else if (scenario === "supply") {
    trendUnit = "percent";
    barUnit = "percent";
    const acc = mean(actual);
    const accPrior = mean(priorYear);
    const onTime = 90 + k() * 6;
    const cover = 18 + k() * 9;
    const back = Math.round((140 + k() * 120) * REGION_SHARE[region] * (period === "12m" ? 4 : period === "6m" ? 2 : 1));
    kpis = [
      { key: "forecastAccuracy", unit: "percent", value: round(acc), delta: round(acc - accPrior, 1), deltaIsPoints: true, lowerIsBetter: false },
      { key: "onTime", unit: "percent", value: round(onTime), delta: round((k() - 0.3) * 4, 1), deltaIsPoints: true, lowerIsBetter: false },
      { key: "stockCover", unit: "days", value: round(cover), delta: round((k() - 0.6) * 18, 1), deltaIsPoints: false, lowerIsBetter: true },
      { key: "backorders", unit: "count", value: back, delta: round((k() - 0.7) * 30, 1), deltaIsPoints: false, lowerIsBetter: true },
    ];
  } else {
    trendUnit = "currency";
    barUnit = "currency";
    const opex = sum(actual);
    const budget = sum(plan);
    const opexPrior = sum(priorYear);
    kpis = [
      { key: "opex", unit: "currency", value: round(opex), delta: rel(opex, opexPrior), deltaIsPoints: false, lowerIsBetter: true },
      { key: "budgetVariance", unit: "percent", value: rel(opex, budget), delta: round((k() - 0.5) * 3, 1), deltaIsPoints: true, lowerIsBetter: true },
      { key: "cash", unit: "days", value: round(38 + k() * 14), delta: round((k() - 0.65) * 12, 1), deltaIsPoints: false, lowerIsBetter: true },
      { key: "dso", unit: "days", value: round(41 + k() * 10), delta: round((k() - 0.6) * 10, 1), deltaIsPoints: false, lowerIsBetter: true },
    ];
  }

  return {
    scenario,
    period,
    region,
    trendUnit,
    barUnit,
    labels: labelsFor(period),
    actual,
    plan,
    priorYear,
    bars: barsFor(scenario, region, period, sum(actual), mean(actual)),
    kpis,
  };
}

/* ---------------------------------------------------------------- */
/* Formatting (locale-aware, no Intl: identical on server and client) */
/* ---------------------------------------------------------------- */

export const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  az: ["Yan", "Fev", "Mar", "Apr", "May", "İyn", "İyl", "Avq", "Sen", "Okt", "Noy", "Dek"],
} as const;

type Loc = "en" | "az";

function fixed(v: number, digits: number, locale: Loc): string {
  const s = Math.abs(v).toFixed(digits);
  const [int, dec] = s.split(".");
  const sep = locale === "az" ? " " : ",";
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  const out = dec ? `${grouped}${locale === "az" ? "," : "."}${dec}` : grouped;
  return v < 0 ? `−${out}` : out;
}

/** Values in the data are thousands for currency; plain for the rest. */
export function formatValue(v: number, unit: Unit, locale: Loc, opts: { compact?: boolean; daysLabel?: string } = {}): string {
  if (unit === "percent") return `${fixed(v, 1, locale)}%`;
  if (unit === "days") return `${fixed(v, 0, locale)} ${opts.daysLabel ?? (locale === "az" ? "gün" : "days")}`;
  if (unit === "count") {
    if (opts.compact && Math.abs(v) >= 10000) return `${fixed(v / 1000, 1, locale)}${locale === "az" ? " min" : "k"}`;
    return fixed(Math.round(v), 0, locale);
  }
  // currency, thousands
  const abs = Math.abs(v);
  if (abs >= 1000) return locale === "az" ? `${fixed(v / 1000, 2, locale)} mln $` : `$${fixed(v / 1000, 2, locale)}M`;
  if (abs >= 1) return locale === "az" ? `${fixed(v, abs >= 100 ? 0 : 1, locale)} min $` : `$${fixed(v, abs >= 100 ? 0 : 1, locale)}k`;
  return locale === "az" ? `${fixed(v * 1000, 2, locale)} $` : `$${fixed(v * 1000, 2, locale)}`;
}

export function formatDelta(delta: number, isPoints: boolean, locale: Loc, ppLabel: string): string {
  const sign = delta > 0 ? "+" : delta < 0 ? "−" : "";
  return `${sign}${fixed(Math.abs(delta), 1, locale)}${isPoints ? ` ${ppLabel}` : "%"}`;
}

export function pointLabel(l: { month: number; sub: number }, period: Period, locale: Loc): string {
  const m = MONTHS[locale][l.month];
  if (period === "12m") return m;
  if (period === "6m") return `${m} ${l.sub === 0 ? "1" : "15"}`;
  return `${m} ${locale === "az" ? "H" : "W"}${l.sub + 1}`;
}

/** Short axis label: only the month for the first sub-period, empty otherwise. */
export function axisLabel(l: { month: number; sub: number }, locale: Loc): string {
  return l.sub === 0 ? MONTHS[locale][l.month] : "";
}
