import { tr, type L } from "@/lib/content-merge";
import type { Locale } from "@/content/types";

/**
 * Quizzes and exercises, stored in lessons.activity_data.
 *
 * The stored form holds the answers. Students only ever receive
 * publicQuiz() (no answers) before they submit, and gradeQuiz() runs on the
 * server, so the answers cannot be read from the page.
 */

export type QuestionKind = "single" | "multiple" | "number";

export interface QuizOption {
  id: string;
  text: L<string>;
  correct: boolean;
}
export interface QuizQuestion {
  id: string;
  kind: QuestionKind;
  prompt: L<string>;
  /** single and multiple */
  options: QuizOption[];
  /** number: the expected value and how far an answer may be from it. */
  answer: number | null;
  tolerance: number;
  explanation: L<string>;
}
export interface QuizData {
  /** Percentage of questions to answer correctly to pass (0 to 100). */
  passPercent: number;
  /** When students see the correct answers: after every attempt, or once they pass. */
  reveal: "always" | "passed";
  questions: QuizQuestion[];
}
export interface ExerciseData {
  /** Shown once the student chooses to see it. Markdown. */
  solution: L<string>;
}

export const QUIZ_LIMITS = { questions: 50, options: 8, text: 2000 };

const str = (v: unknown, max = QUIZ_LIMITS.text) => (typeof v === "string" ? v.slice(0, max) : "");
const loc = (v: unknown): L<string> => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { en: str(o.en), az: str(o.az) };
};
const id = (v: unknown, fallback: string) => (typeof v === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : fallback);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);

const parseJson = (s: string | null | undefined): unknown => {
  try {
    return JSON.parse(s || "null");
  } catch {
    return null;
  }
};

/** A stored or submitted quiz, cleaned: unknown keys dropped, lengths capped. */
export function parseQuiz(input: unknown): QuizData {
  const o = ((typeof input === "string" ? parseJson(input) : input) ?? {}) as Record<string, unknown>;
  const qs = Array.isArray(o.questions) ? o.questions.slice(0, QUIZ_LIMITS.questions) : [];
  const pass = num(o.passPercent);
  return {
    passPercent: pass === null ? 70 : Math.min(100, Math.max(0, Math.round(pass))),
    reveal: o.reveal === "passed" ? "passed" : "always",
    questions: qs.map((raw, i) => {
      const q = (raw ?? {}) as Record<string, unknown>;
      const kind: QuestionKind = q.kind === "multiple" || q.kind === "number" ? q.kind : "single";
      const opts = Array.isArray(q.options) ? q.options.slice(0, QUIZ_LIMITS.options) : [];
      const tol = num(q.tolerance);
      return {
        id: id(q.id, `q${i + 1}`),
        kind,
        prompt: loc(q.prompt),
        options: kind === "number" ? [] : opts.map((r, j) => {
          const op = (r ?? {}) as Record<string, unknown>;
          return { id: id(op.id, `o${j + 1}`), text: loc(op.text), correct: op.correct === true };
        }),
        answer: kind === "number" ? num(q.answer) : null,
        tolerance: kind === "number" && tol !== null ? Math.abs(tol) : 0,
        explanation: loc(q.explanation),
      };
    }),
  };
}

export function parseExercise(input: unknown): ExerciseData {
  const o = ((typeof input === "string" ? parseJson(input) : input) ?? {}) as Record<string, unknown>;
  return { solution: { en: str(o.solution && (o.solution as Record<string, unknown>).en, 30_000), az: str(o.solution && (o.solution as Record<string, unknown>).az, 30_000) } };
}

/** What stops a quiz from being saved, in plain words; null when it is complete. */
export function quizProblem(q: QuizData): string | null {
  if (!q.questions.length) return "Add at least one question.";
  const ids = new Set<string>();
  for (const [i, x] of q.questions.entries()) {
    const n = `Question ${i + 1}`;
    if (ids.has(x.id)) return `${n}: duplicated, remove and add it again.`;
    ids.add(x.id);
    if (!x.prompt?.en?.trim()) return `${n}: write the question in English.`;
    if (x.kind === "number") {
      if (x.answer === null) return `${n}: enter the correct number.`;
      continue;
    }
    if (x.options.length < 2) return `${n}: add at least two answers.`;
    if (x.options.some((o) => !o.text?.en?.trim())) return `${n}: every answer needs English text.`;
    const right = x.options.filter((o) => o.correct).length;
    if (x.kind === "single" && right !== 1) return `${n}: mark exactly one answer as correct.`;
    if (x.kind === "multiple" && right < 1) return `${n}: mark at least one answer as correct.`;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* What students receive                                               */
/* ------------------------------------------------------------------ */

export interface PublicQuestion {
  id: string;
  kind: QuestionKind;
  prompt: string;
  options: { id: string; text: string }[];
}
export interface PublicQuiz {
  passPercent: number;
  questions: PublicQuestion[];
}

export const publicQuiz = (q: QuizData, locale: Locale): PublicQuiz => ({
  passPercent: q.passPercent,
  questions: q.questions.map((x) => ({ id: x.id, kind: x.kind, prompt: tr(x.prompt, locale), options: x.options.map((o) => ({ id: o.id, text: tr(o.text, locale) })) })),
});

export type Answers = Record<string, string[] | number | null>;

export interface QuestionResult {
  id: string;
  correct: boolean;
  /** Present when the quiz reveals answers for this attempt. */
  expected?: string[] | number;
  explanation?: string;
}
export interface QuizResult {
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  passPercent: number;
  revealed: boolean;
  results: QuestionResult[];
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Grades answers against the stored quiz. Runs on the server only. */
export function gradeQuiz(q: QuizData, answers: Answers, locale: Locale): QuizResult {
  const rows = q.questions.map((x) => {
    const given = answers[x.id];
    let correct = false;
    if (x.kind === "number") {
      const v = typeof given === "number" ? given : null;
      correct = v !== null && x.answer !== null && Math.abs(v - x.answer) <= x.tolerance + 1e-9;
    } else {
      const picked = Array.isArray(given) ? given.filter((g) => typeof g === "string") : [];
      correct = sameSet([...new Set(picked)], x.options.filter((o) => o.correct).map((o) => o.id));
    }
    return { x, correct };
  });
  const score = rows.filter((r) => r.correct).length;
  const total = rows.length;
  const percent = total ? Math.round((score / total) * 100) : 0;
  const passed = percent >= q.passPercent;
  const revealed = q.reveal === "always" || passed;
  return {
    score,
    total,
    percent,
    passed,
    passPercent: q.passPercent,
    revealed,
    results: rows.map(({ x, correct }) => ({
      id: x.id,
      correct,
      ...(revealed
        ? {
            expected: x.kind === "number" ? (x.answer ?? 0) : x.options.filter((o) => o.correct).map((o) => o.id),
            explanation: tr(x.explanation, locale) || undefined,
          }
        : {}),
    })),
  };
}

/** Submitted answers, cleaned to the questions that exist. */
export function parseAnswers(q: QuizData, input: unknown): Answers {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: Answers = {};
  for (const x of q.questions) {
    const v = o[x.id];
    if (x.kind === "number") out[x.id] = num(v);
    else out[x.id] = Array.isArray(v) ? v.filter((s): s is string => typeof s === "string" && x.options.some((op) => op.id === s)).slice(0, QUIZ_LIMITS.options) : [];
  }
  return out;
}
