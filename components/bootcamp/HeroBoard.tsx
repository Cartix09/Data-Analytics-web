"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { BootcampCopy } from "@/content/bootcamp/types";
import { fill } from "@/lib/bootcamp/offer";

/**
 * Alish's opening question, made interactive. "10 charts" shows a wall of
 * charts that answer nothing. "4 questions" walks through four questions;
 * each one changes the chart: this March's total (88), then last March for
 * comparison (100, so -12%), then the same total split by store, which
 * shows the whole drop sits in two stores (100, 100, 100, 70, 70).
 *
 * The bars are HTML boxes moved with transform only, so the morph is smooth
 * in Safari as well (SVG geometry does not animate there).
 */

const STORES = [100, 100, 100, 70, 70];
const PLOT = 150; // px, the height of .bc-plot
const SLICE = 0.16; // the total bar is the five store bars side by side
const OVERLAP = 0.03; // slices overlap slightly so no seam shows between them

type Geo = { k: number; sx: number; sy: number; o: number };

function fillGeo(step: number, i: number): Geo {
  if (step >= 4) return { k: i, sx: 0.6, sy: STORES[i] / 100, o: 1 };
  const center = step >= 3 ? 3.1 : 2.5;
  return { k: center - 0.5 + (i - 2) * SLICE, sx: SLICE + OVERLAP, sy: step >= 1 ? 0.88 : 0, o: 1 };
}

function ghostGeo(step: number, i: number): Geo {
  if (step >= 4) return { k: i, sx: 0.6, sy: 1, o: 1 };
  return { k: 1.4 + (i - 2) * SLICE, sx: SLICE + OVERLAP, sy: step >= 3 ? 1 : 0, o: step >= 3 ? 1 : 0 };
}

const bar = (g: Geo) => ({ transform: `translateX(${g.k * 100}%) scaleX(${g.sx}) scaleY(${g.sy})`, opacity: g.o });
const at = (center: number, value: number, show: boolean) => ({
  transform: `translateX(${(center - 0.5) * 100}%) translateY(${-((value / 100) * PLOT + 8)}px)`,
  opacity: show ? 1 : 0,
});
const below = (center: number, show: boolean) => ({ transform: `translateX(${(center - 0.5) * 100}%)`, opacity: show ? 1 : 0 });

const TEN = Array.from({ length: 10 }, (_, k) => ({
  line: k % 3 === 1,
  dim: k % 2 === 0,
  v: Array.from({ length: 6 }, (_, j) => 12 + ((k * 37 + j * 53 + k * j * 11) % 40)),
}));

export function HeroBoard({ b }: { b: BootcampCopy["board"] }) {
  const [mode, setMode] = useState<"charts" | "questions">("charts");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (mode !== "questions" || !playing) return;
    if (step >= 4) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setStep((s) => Math.min(4, s + 1)), step === 0 ? 120 : 1500);
    return () => window.clearTimeout(t);
  }, [mode, playing, step]);

  const play = () => {
    setMode("questions");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(4);
      setPlaying(false);
      return;
    }
    setStep(0);
    setPlaying(true);
  };

  const cur = Math.max(1, step);
  const summary = step >= 4 ? b.answerStrong : b.steps[cur - 1].a;
  const thisCenter = step >= 3 ? 3.1 : 2.5;

  return (
    <div className="bc-board" data-testid="bc-board">
      <p className="text-[17px] font-semibold leading-snug text-white">{b.question}</p>
      <div className="bc-seg mt-4" role="group" aria-label={b.question}>
        <button type="button" aria-pressed={mode === "charts"} onClick={() => setMode("charts")}>
          {b.optCharts}
        </button>
        <button type="button" aria-pressed={mode === "questions"} onClick={play} data-testid="bc-ask">
          {b.optQuestions}
        </button>
      </div>

      <div className="bc-stage">
        <div className="bc-layer" data-on={mode === "charts"} role="img" aria-label={b.chartsLabel} aria-hidden={mode !== "charts"}>
          <div className="bc-ten">
            {TEN.map((c, k) => (
              <div key={k} style={{ ["--i" as string]: k }}>
                <svg viewBox="0 0 80 60" preserveAspectRatio="none" aria-hidden>
                  {c.line ? (
                    <polyline
                      points={c.v.map((v, j) => `${4 + j * 14.4},${58 - v}`).join(" ")}
                      fill="none"
                      stroke="#8f9bbd"
                      strokeOpacity={c.dim ? 0.55 : 0.95}
                      strokeWidth="2.5"
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                    />
                  ) : (
                    c.v.map((v, j) => <rect key={j} x={3 + j * 13} y={60 - v} width="9" height={v} rx="1.5" fill="#8f9bbd" fillOpacity={c.dim ? 0.45 : 0.85} />)
                  )}
                </svg>
              </div>
            ))}
          </div>
        </div>

        <div className="bc-layer" data-on={mode === "questions"} role="img" aria-label={`${b.chartLabel}. ${summary}`} aria-hidden={mode !== "questions"}>
          <div className="bc-plot" aria-hidden>
            {STORES.map((_, i) => (
              <span key={`g${i}`} className="bc-ghost" style={bar(ghostGeo(step, i))} />
            ))}
            {STORES.map((v, i) => (
              <span key={`b${i}`} className="bc-bar" data-hot={step >= 4 && v < 100} style={bar(fillGeo(step, i))} />
            ))}

            <span className="bc-tag text-white" style={at(1.9, 100, step === 3)}>
              <span className="bc-num">100</span>
            </span>
            <span className="bc-tag text-white" style={at(thisCenter, 88, step >= 1 && step < 4)}>
              <span className="bc-num">88</span>
              {step === 3 ? <span className="bc-delta bc-num ml-1.5 align-[1px]">−12%</span> : null}
            </span>
            {STORES.map((v, i) => (
              <span key={`t${i}`} className="bc-tag text-white" style={at(i + 0.5, v, step >= 4)}>
                <span className="bc-num">{v}</span>
              </span>
            ))}
            {STORES.map((v, i) =>
              v < 100 ? (
                <span key={`d${i}`} className="bc-tag" style={at(i + 0.5, 100, step >= 4)}>
                  <span className="bc-delta bc-num">−30%</span>
                </span>
              ) : null
            )}

            <span className="bc-axis" style={below(1.9, step === 3)}>
              {b.lastYear}
            </span>
            <span className="bc-axis" style={below(thisCenter, step >= 1 && step < 4)}>
              {b.thisYear}
            </span>
            {STORES.map((_, i) => (
              <span key={`a${i}`} className="bc-axis" style={below(i + 0.5, step >= 4)}>
                {fill(b.store, { n: i + 1 })}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="bc-caption mt-5 border-t border-white/10 pt-4" aria-live="polite">
        {mode === "charts" ? (
          <p key="charts" className="bc-swap text-[16px] leading-relaxed text-[var(--on-night)]">
            <b className="text-white">{b.chartsStrong}</b> {b.chartsText}
          </p>
        ) : (
          <div key="questions">
            <div className="flex items-center justify-between gap-3">
              <div className="bc-steps" role="group" aria-label={b.optQuestions}>
                {b.steps.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`${i + 1}. ${s.q}`}
                    aria-current={cur === i + 1 ? "step" : undefined}
                    data-state={i + 1 < cur ? "done" : undefined}
                    onClick={() => {
                      setPlaying(false);
                      setStep(i + 1);
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button type="button" onClick={play} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border-0 bg-transparent px-2 text-[14px] font-semibold text-[var(--mist)] hover:text-white">
                <RotateCcw size={15} aria-hidden /> {b.replay}
              </button>
            </div>
            <div key={cur} className="bc-swap mt-3">
              <p className="text-[14.5px] text-[var(--mist)]">{b.steps[cur - 1].q}</p>
              {step >= 4 ? (
                <>
                  <p className="mt-1 text-[16.5px] leading-snug text-[var(--on-night)]">
                    <b className="text-white">{b.answerStrong}</b> {b.answerText}
                  </p>
                  <p className="mt-1.5 text-[13px] text-[var(--mist)]">{b.note}</p>
                </>
              ) : (
                <p className="mt-1 text-[16.5px] font-semibold leading-snug text-white">{b.steps[cur - 1].a}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
