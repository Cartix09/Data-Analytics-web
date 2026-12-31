"use client";

import { useEffect, useRef, useState } from "react";
import type { BootcampCopy } from "@/content/bootcamp/types";
import { fill } from "@/lib/bootcamp/offer";
import { track } from "@/lib/bootcamp/track";
import { CheckGlyph, CrossGlyph } from "./Icons";
import { Cta } from "./Cta";

/** The three-question analytical thinking test. No email needed to see the result. */
export function Quiz({ q }: { q: BootcampCopy["quiz"] }) {
  const total = q.questions.length;
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [moved, setMoved] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const done = i >= total;

  useEffect(() => {
    if (moved) head.current?.focus({ preventScroll: true });
  }, [i, moved]);

  const answer = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.questions[i].correct) setScore((s) => s + 1);
  };

  const next = () => {
    const last = i + 1 >= total;
    if (last) track("quiz_complete", score);
    setPicked(null);
    setMoved(true);
    setI((v) => v + 1);
  };

  const restart = () => {
    setI(0);
    setScore(0);
    setPicked(null);
    setMoved(true);
  };

  if (done) {
    const title = score === total ? q.titles.all : score === total - 1 ? q.titles.two : q.titles.low;
    const text = score === total ? q.texts.all : q.texts.rest;
    const perfect = score === total;
    return (
      <div className="bc-quiz" data-testid="bc-quiz">
        <p className="bc-muted text-[15px]">{q.result}</p>
        <div className="mt-3 flex items-end gap-4">
          <span className="bc-num text-[3.4rem] font-[780] leading-none tracking-[-0.04em]">{fill(q.score, { score, total })}</span>
          <div className="bc-dots mb-3" aria-hidden>
            {q.questions.map((_, k) => (
              <span key={k} data-on={k < score} />
            ))}
          </div>
        </div>
        <h3 ref={head} tabIndex={-1} className="bc-h3 mt-4 !text-[1.45rem] outline-none">
          {title}
        </h3>
        <p className="bc-muted mt-2">{text}</p>
        <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
          {perfect ? (
            <>
              <Cta intent="join" placement="quiz" variant="gold">
                {q.ctaJoin}
              </Cta>
              <Cta intent="free" placement="quiz" variant="line">
                {q.ctaFree}
              </Cta>
            </>
          ) : (
            <>
              <Cta intent="free" placement="quiz" variant="gold">
                {q.ctaFree}
              </Cta>
              <Cta intent="join" placement="quiz" variant="line">
                {q.ctaJoin}
              </Cta>
            </>
          )}
        </div>
        <button type="button" onClick={restart} className="bc-link mt-5 border-0 bg-transparent p-0 text-[15px] font-semibold">
          {q.restart}
        </button>
      </div>
    );
  }

  const cur = q.questions[i];
  const answered = picked !== null;
  const right = picked === cur.correct;
  return (
    <div className="bc-quiz" data-testid="bc-quiz">
      <div className="flex items-center justify-between gap-4">
        <p className="bc-muted text-[15px]">{fill(q.of, { n: i + 1, total })}</p>
        <div className="bc-dots" aria-hidden>
          {q.questions.map((_, k) => (
            <span key={k} data-on={k < i || (k === i && answered)} />
          ))}
        </div>
      </div>
      <h3 ref={head} tabIndex={-1} className="bc-h3 mt-3 !text-[1.35rem] outline-none">
        {cur.q}
      </h3>
      <div className="mt-3">
        {cur.options.map((o, k) => {
          const state = !answered ? undefined : k === cur.correct ? "right" : k === picked ? "wrong" : "dim";
          return (
            <button key={k} type="button" className="bc-opt" data-state={state} disabled={answered} onClick={() => answer(k)} aria-pressed={picked === k}>
              <span className="bc-mark" aria-hidden>
                {state === "right" ? <CheckGlyph size={14} /> : state === "wrong" ? <CrossGlyph size={13} /> : String.fromCharCode(65 + k)}
              </span>
              <span>{o}</span>
            </button>
          );
        })}
      </div>
      <div className="bc-disc" data-open={answered}>
        <div className="bc-disc-panel" inert={!answered}>
          <div className="bc-disc-inner">
            <div className="pt-5" aria-live="polite">
              {answered ? (
                <p className="text-[16.5px] leading-relaxed">
                  <b className={right ? "text-[#1f7a44]" : "text-[#b42d26]"}>{right ? q.right : q.wrong}</b> {cur.why}
                </p>
              ) : null}
              <button type="button" className="bc-btn bc-btn-night mt-5" onClick={next}>
                {i + 1 < total ? q.next : q.seeResult}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
