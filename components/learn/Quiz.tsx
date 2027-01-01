"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleX, RotateCcw } from "lucide-react";
import type { PublicQuiz, QuizResult } from "@/lib/quiz";
import { fmt } from "@/lib/locale";
import { cn } from "@/lib/cn";

type Labels = {
  intro: string;
  introOne: string;
  chooseOne: string;
  chooseMany: string;
  enterNumber: string;
  numberLabel: string;
  submit: string;
  submitting: string;
  answerAll: string;
  score: string;
  passed: string;
  failed: string;
  retry: string;
  correct: string;
  incorrect: string;
  correctAnswer: string;
  explanation: string;
  hidden: string;
  history: string;
  historyRow: string;
  error: string;
  passedShort: string;
  notPassedShort: string;
};

type Attempt = { score: number; total: number; passed: boolean; at: number; label: string };

type Answer = string[] | string;

/**
 * A quiz lesson. The page never holds the correct answers: the server grades
 * each attempt (api/learn/quiz) and returns the result, with the answers
 * when the quiz reveals them.
 */
export function Quiz({ lessonId, quiz, last, attempts, t }: { lessonId: string; quiz: PublicQuiz; last: QuizResult | null; attempts: Attempt[]; t: Labels }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [result, setResult] = useState<QuizResult | null>(last);
  const [given, setGiven] = useState<Record<string, Answer> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const answered = (id: string, kind: string) => {
    const a = answers[id];
    return kind === "number" ? typeof a === "string" && a.trim() !== "" && Number.isFinite(Number(a.replace(",", "."))) : Array.isArray(a) && a.length > 0;
  };
  const submit = () => {
    if (!quiz.questions.every((q) => answered(q.id, q.kind))) return setError(t.answerAll);
    setError(null);
    start(async () => {
      const payload = Object.fromEntries(quiz.questions.map((q) => [q.id, q.kind === "number" ? Number(String(answers[q.id]).replace(",", ".")) : answers[q.id]]));
      const res = await fetch("/api/learn/quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lessonId, answers: payload }) }).catch(() => null);
      const data = res?.ok ? ((await res.json().catch(() => null)) as { result?: QuizResult } | null) : null;
      if (!data?.result) return setError(t.error);
      setGiven(answers);
      setResult(data.result);
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    });
  };

  if (result) {
    const byId = new Map(result.results.map((r) => [r.id, r]));
    return (
      <div>
        <div className={cn("rounded-xl border p-5 sm:p-6", result.passed ? "border-success/30 bg-success/10" : "border-warning/30 bg-warning/10")} role="status">
          <p className="flex items-center gap-2 text-title-sm">
            {result.passed ? <CircleCheck className="h-5 w-5 text-[#1f6b43]" aria-hidden /> : <CircleX className="h-5 w-5 text-[#7a5410]" aria-hidden />}
            {fmt(t.score, { a: result.score, b: result.total, p: result.percent })}
          </p>
          <p className="mt-1.5 text-[14.5px] text-fg-muted">{result.passed ? t.passed : fmt(t.failed, { p: result.passPercent })}</p>
          {!result.revealed ? <p className="mt-1 text-[14px] text-fg-muted">{t.hidden}</p> : null}
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setAnswers({});
              setGiven(null);
            }}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border border-ink bg-white px-4 text-[14.5px] font-medium transition-transform duration-150 active:scale-[0.97]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            {t.retry}
          </button>
        </div>
        <ol className="mt-6 space-y-4">
          {quiz.questions.map((q, i) => {
            const r = byId.get(q.id);
            const mine = given?.[q.id];
            const expected = r?.expected;
            return (
              <li key={q.id} className="rounded-xl border border-line bg-white p-5">
                <p className="flex items-start gap-2.5 text-[15.5px] font-medium">
                  <span className="tabular text-fg-subtle">{i + 1}.</span>
                  <span className="flex-1 whitespace-pre-line">{q.prompt}</span>
                  {r ? (
                    <span className={cn("inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold", r.correct ? "text-[#1f6b43]" : "text-danger")}>
                      {r.correct ? <CircleCheck className="h-4 w-4" aria-hidden /> : <CircleX className="h-4 w-4" aria-hidden />}
                      {r.correct ? t.correct : t.incorrect}
                    </span>
                  ) : null}
                </p>
                {mine !== undefined ? (
                  <p className="mt-2 pl-6 text-[14px] text-fg-muted">
                    {q.kind === "number" ? String(mine) : (Array.isArray(mine) ? mine : []).map((id) => q.options.find((o) => o.id === id)?.text).filter(Boolean).join("; ")}
                  </p>
                ) : null}
                {expected !== undefined && !r?.correct ? (
                  <p className="mt-2 pl-6 text-[14px]">
                    <span className="font-medium">{t.correctAnswer}: </span>
                    {typeof expected === "number" ? String(expected) : expected.map((id) => q.options.find((o) => o.id === id)?.text).filter(Boolean).join("; ")}
                  </p>
                ) : null}
                {r?.explanation ? (
                  <p className="mt-2 pl-6 text-[14px] leading-relaxed text-fg-muted">
                    <span className="font-medium text-fg">{t.explanation}: </span>
                    {r.explanation}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
        <History attempts={attempts} t={t} />
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
    >
      <p className="text-[14.5px] text-fg-muted">{quiz.questions.length === 1 ? fmt(t.introOne, { p: quiz.passPercent }) : fmt(t.intro, { n: quiz.questions.length, p: quiz.passPercent })}</p>
      <ol className="mt-5 space-y-4">
        {quiz.questions.map((q, i) => (
          <li key={q.id}>
            <fieldset className="rounded-xl border border-line bg-white p-5">
              <legend className="sr-only">{`${i + 1}. ${q.prompt}`}</legend>
              <p aria-hidden className="flex gap-2.5 text-[15.5px] font-medium">
                <span className="tabular text-fg-subtle">{i + 1}.</span>
                <span className="whitespace-pre-line">{q.prompt}</span>
              </p>
              <p className="mt-1 pl-6 text-[13px] text-fg-subtle">{q.kind === "multiple" ? t.chooseMany : q.kind === "number" ? t.enterNumber : t.chooseOne}</p>
              {q.kind === "number" ? (
                <label className="mt-3 block pl-6">
                  <span className="sr-only">{t.numberLabel}</span>
                  <input
                    inputMode="decimal"
                    value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                    placeholder={t.numberLabel}
                    className="h-11 w-48 rounded-md border border-line-strong bg-white px-3 text-[15px] tabular outline-none focus:border-ink"
                  />
                </label>
              ) : (
                <div className="mt-3 space-y-2 pl-6">
                  {q.options.map((o) => {
                    const picked = Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(o.id);
                    return (
                      <label key={o.id} className={cn("flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3.5 py-2.5 text-[15px] transition-colors", picked ? "border-ink bg-paper" : "border-line hover:border-line-strong")}>
                        <input
                          type={q.kind === "multiple" ? "checkbox" : "radio"}
                          name={q.id}
                          checked={picked}
                          onChange={() =>
                            setAnswers((a) => {
                              const cur = Array.isArray(a[q.id]) ? (a[q.id] as string[]) : [];
                              return { ...a, [q.id]: q.kind === "multiple" ? (cur.includes(o.id) ? cur.filter((x) => x !== o.id) : [...cur, o.id]) : [o.id] };
                            })
                          }
                          className="mt-1 h-4 w-4 shrink-0 accent-[rgb(var(--accent-ink-rgb))]"
                        />
                        <span className="whitespace-pre-line">{o.text}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </fieldset>
          </li>
        ))}
      </ol>
      {error ? (
        <p role="alert" className="mt-4 text-[14px] text-danger">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="mt-5 inline-flex min-h-12 items-center rounded-md bg-ink px-6 text-[15px] font-semibold text-fg-inverse transition-transform duration-150 active:scale-[0.97] disabled:opacity-70">
        {pending ? t.submitting : t.submit}
      </button>
      <History attempts={attempts} t={t} />
    </form>
  );
}

function History({ attempts, t }: { attempts: Attempt[]; t: Labels }) {
  if (!attempts.length) return null;
  return (
    <div className="mt-8">
      <p className="text-[14px] font-semibold">{t.history}</p>
      <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-white text-[14px]">
        {attempts.map((a) => (
          <li key={a.at} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="text-fg-muted">{a.label}</span>
            <span className="tabular">{fmt(t.historyRow, { a: a.score, b: a.total })}</span>
            <span className={cn("text-[13px] font-medium", a.passed ? "text-[#1f6b43]" : "text-[#7a5410]")}>{a.passed ? t.passedShort : t.notPassedShort}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
