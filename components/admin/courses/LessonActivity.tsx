"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { QUIZ_LIMITS, quizProblem, type ExerciseData, type QuestionKind, type QuizData, type QuizQuestion } from "@/lib/quiz";
import { saveLessonActivity } from "@/app/admin/actions/learning";
import { UnsavedGuard } from "../client";
import { useToast } from "../toast";
import { Badge, btn, Card, inputBase, inputCls } from "../ui";

type L = { en: string; az: string };
const blank = (): L => ({ en: "", az: "" });
/** Stored text may lack a language: always two strings in the editor. */
const norm = (l: { en?: string | null; az?: string | null } | null | undefined): L => ({ en: l?.en ?? "", az: l?.az ?? "" });
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const KIND_LABEL: Record<QuestionKind, string> = { single: "One correct answer", multiple: "Several correct answers", number: "A number" };

function newQuestion(kind: QuestionKind = "single"): QuizQuestion {
  return {
    id: uid("q"),
    kind,
    prompt: blank(),
    options: kind === "number" ? [] : [{ id: uid("o"), text: blank(), correct: true }, { id: uid("o"), text: blank(), correct: false }],
    answer: null,
    tolerance: 0,
    explanation: blank(),
  };
}

/** Two short fields, English and Azerbaijani, side by side on wide screens. */
function Bilingual({ id, label, value, onChange, multiline, required, help }: { id: string; label: string; value: L; onChange: (v: L) => void; multiline?: boolean; required?: boolean; help?: string }) {
  const Field = multiline ? "textarea" : "input";
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13.5px] font-medium">
        {label}
        {required ? <span className="text-fg-subtle"> (English required)</span> : null}
      </legend>
      <div className="grid gap-2 md:grid-cols-2">
        {(["en", "az"] as const).map((lang) => (
          <div key={lang}>
            <label htmlFor={`${id}-${lang}`} className="sr-only">
              {label}, {lang === "en" ? "English" : "Azerbaijani"}
            </label>
            <Field
              id={`${id}-${lang}`}
              value={value[lang]}
              maxLength={QUIZ_LIMITS.text}
              rows={multiline ? 2 : undefined}
              placeholder={lang === "en" ? "English" : "Azərbaycanca"}
              lang={lang}
              onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
              className={cn(inputCls, multiline && "min-h-[3.5rem] resize-y")}
            />
          </div>
        ))}
      </div>
      {help ? <p className="mt-1 text-[12.5px] text-fg-subtle">{help}</p> : null}
    </fieldset>
  );
}

/**
 * The questions of a quiz lesson. Students answer in the portal; the
 * website marks them, so the correct answers never reach the browser
 * before the student submits.
 */
export function QuizBuilder({ lessonId, initial, published }: { lessonId: string; initial: QuizData; published: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [quiz, setQuiz] = useState<QuizData>(initial.questions.length ? initial : { ...initial, questions: [newQuestion()] });
  const [dirty, setDirty] = useState(!initial.questions.length);
  const [pending, start] = useTransition();
  const problem = quizProblem(quiz);

  const update = (fn: (q: QuizData) => QuizData) => {
    setQuiz(fn);
    setDirty(true);
  };
  const setQ = (i: number, patch: Partial<QuizQuestion>) => update((q) => ({ ...q, questions: q.questions.map((x, k) => (k === i ? { ...x, ...patch } : x)) }));
  const move = (i: number, d: -1 | 1) =>
    update((q) => {
      const list = [...q.questions];
      const j = i + d;
      if (j < 0 || j >= list.length) return q;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...q, questions: list };
    });

  const save = () =>
    start(async () => {
      const r = await saveLessonActivity(lessonId, JSON.stringify(quiz));
      if (!r.ok) return toast("error", r.error);
      setDirty(false);
      toast("success", r.message ?? "Saved.");
      router.refresh();
    });

  return (
    <Card
      title="Quiz questions"
      description="Students see one question after another and get their score when they submit. The website marks the answers."
      actions={
        <button type="button" className={btn("primary", "sm")} disabled={pending || !dirty} onClick={save}>
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
          Save quiz
        </button>
      }
    >
      <UnsavedGuard dirty={dirty} />
      <div className="flex flex-wrap items-end gap-4 border-b border-line pb-5">
        <div>
          <label htmlFor="quiz-pass" className="mb-1.5 block text-[13.5px] font-medium">
            Pass mark
          </label>
          <div className="flex items-center gap-2">
            <input
              id="quiz-pass"
              inputMode="numeric"
              value={String(quiz.passPercent)}
              onChange={(e) => update((q) => ({ ...q, passPercent: Math.min(100, Number(e.target.value.replace(/[^\d]/g, "") || 0)) }))}
              className={cn(inputBase, "block px-3 py-2 text-[14.5px] w-20")}
            />
            <span className="text-[14px] text-fg-muted">% correct</span>
          </div>
        </div>
        <div>
          <label htmlFor="quiz-reveal" className="mb-1.5 block text-[13.5px] font-medium">
            Show the correct answers
          </label>
          <select id="quiz-reveal" value={quiz.reveal} onChange={(e) => update((q) => ({ ...q, reveal: e.target.value === "passed" ? "passed" : "always" }))} className={cn(inputBase, "block px-3 py-2 text-[14.5px] h-10 w-auto")}>
            <option value="always">After every attempt</option>
            <option value="passed">Only once the student passes</option>
          </select>
        </div>
        <p className="text-[12.5px] text-fg-subtle md:ml-auto md:max-w-xs">A passed quiz completes the lesson. Students can try again as often as they like; every attempt is kept.</p>
      </div>

      <div role="status" className="mt-4">
        {problem ? (
          <Badge tone="warning">{published ? `Students can see this quiz: ${problem}` : `Not ready to publish: ${problem}`}</Badge>
        ) : (
          <Badge tone="success">
            {quiz.questions.length} {quiz.questions.length === 1 ? "question" : "questions"}, ready
          </Badge>
        )}
        {dirty ? <Badge tone="info" className="ml-2">Unsaved changes</Badge> : null}
      </div>

      <ol className="mt-5 space-y-5">
        {quiz.questions.map((q, i) => (
          <li key={q.id} className="rounded-lg border border-line bg-paper/40 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h3 className="text-[14.5px] font-semibold">Question {i + 1}</h3>
              <label htmlFor={`${q.id}-kind`} className="sr-only">
                Answer type of question {i + 1}
              </label>
              <select
                id={`${q.id}-kind`}
                value={q.kind}
                onChange={(e) => {
                  const kind = e.target.value as QuestionKind;
                  // One correct answer: keep the first one that was marked.
                  const firstRight = Math.max(0, q.options.findIndex((x) => x.correct));
                  const options = kind === "number" ? [] : q.options.length ? q.options.map((o, k) => ({ ...o, correct: kind === "single" ? k === firstRight : o.correct })) : newQuestion(kind).options;
                  setQ(i, { kind, options });
                }}
                className={cn(inputBase, "h-8 w-auto px-2 text-[13px]")}
              >
                {(Object.keys(KIND_LABEL) as QuestionKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </select>
              <span className="ml-auto flex items-center">
                <IconBtn label={`Move question ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="h-3.5 w-3.5" />
                </IconBtn>
                <IconBtn label={`Move question ${i + 1} down`} disabled={i === quiz.questions.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown className="h-3.5 w-3.5" />
                </IconBtn>
                <IconBtn label={`Remove question ${i + 1}`} disabled={quiz.questions.length === 1} onClick={() => update((x) => ({ ...x, questions: x.questions.filter((_, k) => k !== i) }))} danger>
                  <Trash2 className="h-3.5 w-3.5" />
                </IconBtn>
              </span>
            </div>

            <Bilingual id={`${q.id}-prompt`} label="Question" value={norm(q.prompt)} onChange={(prompt) => setQ(i, { prompt })} multiline required />

            {q.kind === "number" ? (
              <div className="mt-4 flex flex-wrap gap-4">
                <div>
                  <label htmlFor={`${q.id}-answer`} className="mb-1.5 block text-[13.5px] font-medium">
                    Correct number
                  </label>
                  <input
                    id={`${q.id}-answer`}
                    inputMode="decimal"
                    defaultValue={q.answer ?? ""}
                    onChange={(e) => {
                      const v = e.target.value.trim().replace(",", ".");
                      setQ(i, { answer: v === "" || !Number.isFinite(Number(v)) ? null : Number(v) });
                    }}
                    className={cn(inputBase, "block px-3 py-2 text-[14.5px] w-40")}
                  />
                </div>
                <div>
                  <label htmlFor={`${q.id}-tol`} className="mb-1.5 block text-[13.5px] font-medium">
                    Also accept answers within
                  </label>
                  <input
                    id={`${q.id}-tol`}
                    inputMode="decimal"
                    defaultValue={q.tolerance || ""}
                    placeholder="0"
                    onChange={(e) => {
                      const v = Number(e.target.value.trim().replace(",", "."));
                      setQ(i, { tolerance: Number.isFinite(v) ? Math.abs(v) : 0 });
                    }}
                    className={cn(inputBase, "block px-3 py-2 text-[14.5px] w-32")}
                  />
                  <p className="mt-1 text-[12.5px] text-fg-subtle">For rounding, such as 0.5.</p>
                </div>
              </div>
            ) : (
              <fieldset className="mt-4">
                <legend className="mb-2 text-[13.5px] font-medium">Answers, with the correct {q.kind === "single" ? "one" : "ones"} marked</legend>
                <ul className="space-y-2">
                  {q.options.map((o, j) => (
                    <li key={o.id} className="flex flex-wrap items-start gap-2 sm:flex-nowrap">
                      <label className="mt-2 inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-[13px] text-fg-muted">
                        <input
                          type={q.kind === "single" ? "radio" : "checkbox"}
                          name={`${q.id}-correct`}
                          checked={o.correct}
                          onChange={(e) => setQ(i, { options: q.options.map((x, k) => (q.kind === "single" ? { ...x, correct: k === j } : k === j ? { ...x, correct: e.target.checked } : x)) })}
                          className="h-4 w-4 accent-[#0b6f80]"
                        />
                        <span className={cn("w-14", o.correct && "font-medium text-success")}>{o.correct ? "Correct" : "Wrong"}</span>
                      </label>
                      <input
                        aria-label={`Answer ${j + 1} of question ${i + 1}, English`}
                        value={o.text?.en ?? ""}
                        maxLength={QUIZ_LIMITS.text}
                        placeholder={`Answer ${j + 1}`}
                        onChange={(e) => setQ(i, { options: q.options.map((x, k) => (k === j ? { ...x, text: { ...norm(x.text), en: e.target.value } } : x)) })}
                        className={cn(inputBase, "block px-3 py-2 text-[14.5px] min-w-0 flex-1")}
                      />
                      <input
                        aria-label={`Answer ${j + 1} of question ${i + 1}, Azerbaijani`}
                        value={o.text?.az ?? ""}
                        lang="az"
                        maxLength={QUIZ_LIMITS.text}
                        placeholder="Azərbaycanca"
                        onChange={(e) => setQ(i, { options: q.options.map((x, k) => (k === j ? { ...x, text: { ...norm(x.text), az: e.target.value } } : x)) })}
                        className={cn(inputBase, "block px-3 py-2 text-[14.5px] min-w-0 flex-1")}
                      />
                      <IconBtn label={`Remove answer ${j + 1}`} disabled={q.options.length <= 2} onClick={() => setQ(i, { options: q.options.filter((_, k) => k !== j) })} danger>
                        <Trash2 className="h-3.5 w-3.5" />
                      </IconBtn>
                    </li>
                  ))}
                </ul>
                {q.options.length < QUIZ_LIMITS.options ? (
                  <button type="button" className={cn(btn("ghost", "sm"), "mt-2")} onClick={() => setQ(i, { options: [...q.options, { id: uid("o"), text: blank(), correct: false }] })}>
                    <Plus className="h-3.5 w-3.5" aria-hidden /> Add an answer
                  </button>
                ) : null}
              </fieldset>
            )}

            <div className="mt-4">
              <Bilingual id={`${q.id}-why`} label="Explanation (optional)" value={norm(q.explanation)} onChange={(explanation) => setQ(i, { explanation })} multiline help="Shown with the correct answer after the student submits." />
            </div>
          </li>
        ))}
      </ol>

      {quiz.questions.length < QUIZ_LIMITS.questions ? (
        <div className="mt-5 flex flex-wrap gap-2">
          {(Object.keys(KIND_LABEL) as QuestionKind[]).map((k) => (
            <button key={k} type="button" className={btn("secondary", "sm")} onClick={() => update((q) => ({ ...q, questions: [...q.questions, newQuestion(k)] }))}>
              <Plus className="h-3.5 w-3.5" aria-hidden /> {k === "single" ? "Add a question" : k === "multiple" ? "Add a several-answers question" : "Add a number question"}
            </button>
          ))}
        </div>
      ) : null}
    </Card>
  );
}

/** The solution of an exercise lesson: hidden from students until they choose to see it. */
export function ExerciseSolution({ lessonId, initial }: { lessonId: string; initial: ExerciseData }) {
  const toast = useToast();
  const router = useRouter();
  const [solution, setSolution] = useState<L>(norm(initial.solution));
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const r = await saveLessonActivity(lessonId, JSON.stringify({ solution }));
      if (!r.ok) return toast("error", r.error);
      setDirty(false);
      toast("success", r.message ?? "Saved.");
      router.refresh();
    });
  return (
    <Card
      title="Solution"
      description="Students see it only after they choose Show the solution. Put the task itself in the lesson text above, and attach datasets in Materials."
      actions={
        <button type="button" className={btn("primary", "sm")} disabled={pending || !dirty} onClick={save}>
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
          Save solution
        </button>
      }
    >
      <UnsavedGuard dirty={dirty} />
      <div className="grid gap-4 lg:grid-cols-2">
        {(["en", "az"] as const).map((lang) => (
          <div key={lang}>
            <label htmlFor={`solution-${lang}`} className="mb-1.5 block text-[13.5px] font-medium">
              {lang === "en" ? "English" : "Azerbaijani"}
            </label>
            <textarea
              id={`solution-${lang}`}
              lang={lang}
              rows={10}
              maxLength={30_000}
              value={solution[lang]}
              onChange={(e) => {
                setSolution((s) => ({ ...s, [lang]: e.target.value }));
                setDirty(true);
              }}
              className={cn(inputCls, "font-mono text-[13.5px] leading-relaxed")}
            />
          </div>
        ))}
      </div>
      <p className="mt-2 text-[12.5px] text-fg-subtle">Formatting: ## heading, **bold**, - list item, 1. numbered step, and `code`. To hide a file until then, mark it as a solution file in Materials.</p>
    </Card>
  );
}

function IconBtn({ label, onClick, children, disabled, danger }: { label: string; onClick: () => void; children: React.ReactNode; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={label} aria-label={label} className={cn("inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-paper-2 disabled:opacity-30", danger ? "hover:text-danger" : "hover:text-fg")}>
      {children}
    </button>
  );
}
