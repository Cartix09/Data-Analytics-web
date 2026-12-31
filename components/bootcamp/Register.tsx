"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { BcLocale, BootcampCopy, BootcampSettings, Intent } from "@/content/bootcamp/types";
import { buildMessage, fill, whatsappHref } from "@/lib/bootcamp/offer";
import { getAttribution, sourceLabel, track } from "@/lib/bootcamp/track";
import { CrossGlyph, InstagramGlyph, WhatsAppGlyph } from "./Icons";

type SheetCopy = Pick<BootcampCopy, "sheet" | "form" | "messages" | "meta"> & { modules: BootcampCopy["programme"]["modules"] };

interface Ctx {
  open: (intent: Intent, placement: string) => void;
  isOpen: boolean;
}

const RegisterContext = createContext<Ctx>({ open: () => {}, isOpen: false });
export const useRegister = () => useContext(RegisterContext);

interface Props {
  children: ReactNode;
  locale: BcLocale;
  copy: SheetCopy;
  contacts: BootcampSettings["contacts"];
  tagSource: boolean;
  closed: boolean;
  formAvailable: boolean;
}

const INTENTS: Intent[] = ["join", "free", "modules"];
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function RegisterProvider({ children, locale, copy, contacts, tagSource, closed, formAvailable }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"closed" | "open" | "closing">("closed");
  const [intent, setIntent] = useState<Intent>("join");
  const [modules, setModules] = useState<number[]>([]);
  const [view, setView] = useState<"channels" | "form">("channels");
  const [copied, setCopied] = useState<"idle" | "copied" | "selected">("idle");
  const [source, setSource] = useState<string | undefined>(undefined);
  const msgRef = useRef<HTMLParagraphElement>(null);

  const finishClose = useCallback(() => {
    ref.current?.close();
    setState("closed");
    document.documentElement.style.removeProperty("overflow");
  }, []);

  const close = useCallback(() => {
    setState("closing");
    window.setTimeout(finishClose, reducedMotion() ? 0 : 250);
  }, [finishClose]);

  const open = useCallback(
    (next: Intent, placement: string) => {
      track("cta_click", `${placement}:${next}`);
      setIntent(next);
      setView("channels");
      setCopied("idle");
      setSource(tagSource ? sourceLabel() : undefined);
      const d = ref.current;
      if (!d) return;
      if (!d.open) d.showModal();
      // Start on the title, so screen readers announce the sheet and no button shows a focus ring.
      d.querySelector<HTMLElement>("#bc-sheet-title")?.focus({ preventScroll: true });
      document.documentElement.style.overflow = "hidden";
      requestAnimationFrame(() => requestAnimationFrame(() => setState("open")));
    },
    [tagSource]
  );

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onCancel = (e: Event) => {
      e.preventDefault();
      close();
    };
    d.addEventListener("cancel", onCancel);
    return () => d.removeEventListener("cancel", onCancel);
  }, [close]);

  const message = useMemo(() => buildMessage(copy, intent, modules, source), [copy, intent, modules, source]);
  const needsModules = intent === "modules" && modules.length === 0;
  const s = copy.sheet;

  const copyMessage = () => {
    const done = () => setCopied("copied");
    const select = () => {
      const el = msgRef.current;
      if (!el) return;
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      setCopied("selected");
    };
    try {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(message).then(done, select);
      else select();
    } catch {
      select();
    }
  };

  const onChannel = (channel: "whatsapp" | "instagram") => {
    track(channel === "whatsapp" ? "whatsapp_click" : "instagram_click", intent);
    if (intent === "free") track("free_request", channel);
    if (channel === "instagram") copyMessage();
  };

  const toggleModule = (n: number) => setModules((m) => (m.includes(n) ? m.filter((x) => x !== n) : [...m, n]));

  return (
    <RegisterContext.Provider value={{ open, isOpen: state !== "closed" }}>
      {children}
      <dialog
        ref={ref}
        className="bc-sheet"
        data-state={state}
        aria-labelledby="bc-sheet-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="bc-sheet-body">
          <div className="bc-grab" aria-hidden />
          <div className="flex items-start justify-between gap-4">
            <h2 id="bc-sheet-title" tabIndex={-1} className="text-[1.5rem] font-[720] leading-tight tracking-[-0.02em] outline-none">
              {view === "form" ? copy.form.title : s.titles[intent]}
            </h2>
            <button type="button" onClick={close} className="bc-btn bc-btn-line bc-btn-sm -mr-1 !min-h-[44px] !w-11 !px-0" aria-label={s.close}>
              <CrossGlyph size={16} />
            </button>
          </div>

          {view === "channels" ? (
            <>
              <div className="bc-tabs mt-4" role="group" aria-label={copy.meta.courseName}>
                {INTENTS.map((i) => (
                  <button key={i} type="button" aria-pressed={intent === i} onClick={() => setIntent(i)}>
                    {s.tabs[i]}
                  </button>
                ))}
              </div>
              <p className="bc-muted mt-4">{closed ? s.closedNote : s.bodies[intent]}</p>

              {intent === "modules" ? (
                <fieldset className="mt-4 border-0 p-0">
                  <legend className="mb-2 text-[15px] font-semibold">{s.pickModules}</legend>
                  <div className="flex flex-wrap gap-2">
                    {copy.modules
                      .filter((m) => !m.free)
                      .map((m) => (
                        <label key={m.n} className="bc-chip">
                          <input type="checkbox" checked={modules.includes(m.n)} onChange={() => toggleModule(m.n)} />
                          <span>
                            {m.n}. {m.title}
                          </span>
                        </label>
                      ))}
                  </div>
                  {needsModules ? <p className="bc-muted mt-2 text-[14px]">{s.pickHint}</p> : null}
                </fieldset>
              ) : null}

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-[15px] font-semibold">{s.message}</span>
                  <button type="button" onClick={copyMessage} className="bc-link border-0 bg-transparent p-0 text-[14.5px] font-semibold" aria-live="polite">
                    {copied === "copied" ? s.copied : copied === "selected" ? s.selected : s.copy}
                  </button>
                </div>
                <p ref={msgRef} className="bc-msg" data-testid="bc-message">
                  {/* Words joined by a hyphen ("Bootcamp-ə") stay on one line; the text itself is unchanged, so copying it is exact. */}
                  {message.split(/(\S+-\S+)/u).map((part, k) =>
                    k % 2 ? (
                      <span key={k} className="whitespace-nowrap">
                        {part}
                      </span>
                    ) : (
                      part
                    )
                  )}
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <a
                  href={needsModules ? undefined : whatsappHref(contacts.whatsappDigits, message)}
                  target="_blank"
                  rel="noopener"
                  aria-disabled={needsModules || undefined}
                  onClick={(e) => (needsModules ? e.preventDefault() : onChannel("whatsapp"))}
                  className="bc-btn bc-btn-wa"
                  data-testid="bc-whatsapp"
                >
                  <WhatsAppGlyph /> {s.whatsapp}
                </a>
                <a
                  href={needsModules ? undefined : contacts.instagramDm}
                  target="_blank"
                  rel="noopener"
                  aria-disabled={needsModules || undefined}
                  onClick={(e) => (needsModules ? e.preventDefault() : onChannel("instagram"))}
                  className="bc-btn bc-btn-night"
                  data-testid="bc-instagram"
                >
                  <InstagramGlyph /> {s.instagram}
                </a>
              </div>
              <p className="bc-muted mt-3 text-[14px] leading-snug">{fill(s.instagramHint, { handle: contacts.instagramHandle })}</p>

              {formAvailable && !closed ? (
                <p className="mt-4 text-[15px]">
                  <span className="bc-muted">{s.or} </span>
                  <button
                    type="button"
                    className="bc-link border-0 bg-transparent p-0 font-semibold"
                    onClick={() => {
                      setView("form");
                      track("form_open", intent);
                    }}
                  >
                    {s.form}
                  </button>
                </p>
              ) : null}
              <p className="bc-muted mt-4 border-t border-line pt-4 text-[13.5px] leading-snug">{s.privacy}</p>
            </>
          ) : (
            <ApplyForm locale={locale} copy={copy} intent={intent} modules={modules} onBack={() => setView("channels")} onDone={close} />
          )}
        </div>
      </dialog>
    </RegisterContext.Provider>
  );
}

interface FormProps {
  locale: BcLocale;
  copy: SheetCopy;
  intent: Intent;
  modules: number[];
  onBack: () => void;
  onDone: () => void;
}

type FormState = { status: "idle" | "sending" } | { status: "success"; ref?: string } | { status: "error"; error: keyof BootcampCopy["form"]["errors"] };

function ApplyForm({ locale, copy, intent, modules, onBack, onDone }: FormProps) {
  const f = copy.form;
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [errors, setErrors] = useState<Partial<Record<"name" | "email" | "phone" | "modules", string>>>({});

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const note = String(data.get("note") ?? "").trim();
    const next: typeof errors = {};
    if (name.length < 2) next.name = f.errors.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) next.email = f.errors.email;
    if (phone && !(/^\+?[\d\s().-]+$/.test(phone) && phone.replace(/\D/g, "").length >= 6)) next.phone = f.errors.phone;
    if (intent === "modules" && modules.length === 0) next.modules = f.errors.modules;
    setErrors(next);
    if (Object.keys(next).length) {
      const first = e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`);
      first?.focus();
      return;
    }
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/bootcamp/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent,
          modules: intent === "modules" ? modules : undefined,
          name,
          email,
          phone: phone || undefined,
          note: note || undefined,
          locale,
          page: window.location.pathname,
          attribution: getAttribution(),
          website: String(data.get("website") ?? ""),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; ref?: string; error?: string };
      if (res.ok && json.ok) {
        track("application_submit", intent);
        if (intent === "free") track("free_request", "form");
        setState({ status: "success", ref: json.ref });
        return;
      }
      const err = json.error === "notConfigured" || json.error === "rateLimited" || json.error === "closed" ? json.error : "generic";
      setState({ status: "error", error: err });
    } catch {
      setState({ status: "error", error: "generic" });
    }
  };

  if (state.status === "success") {
    return (
      <div className="mt-4" role="status">
        <p className="text-[1.15rem] font-semibold">{f.successTitle}</p>
        <p className="bc-muted mt-2">{f.successBody}</p>
        {state.ref ? <p className="bc-muted bc-num mt-3 text-[14px]">{fill(f.ref, { ref: state.ref })}</p> : null}
        <button type="button" className="bc-btn bc-btn-night mt-6 w-full" onClick={onDone}>
          {f.another}
        </button>
      </div>
    );
  }

  const field = (name: "name" | "email" | "phone", label: string, type: string, autoComplete: string, optional = false) => (
    <div>
      <label htmlFor={`bc-f-${name}`} className="mb-1.5 block text-[15px] font-semibold">
        {label}
        {optional ? <span className="bc-muted font-normal"> ({f.optional})</span> : null}
      </label>
      <input
        id={`bc-f-${name}`}
        name={name}
        type={type}
        autoComplete={autoComplete}
        inputMode={name === "phone" ? "tel" : name === "email" ? "email" : undefined}
        className="bc-input"
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `bc-f-${name}-err` : undefined}
        required={!optional}
      />
      {errors[name] ? (
        <p id={`bc-f-${name}-err`} className="mt-1.5 text-[14px] font-medium text-[#b42d26]">
          {errors[name]}
        </p>
      ) : null}
    </div>
  );

  return (
    <form className="mt-4 grid gap-4" onSubmit={submit} noValidate>
      <p className="bc-muted">{copy.sheet.titles[intent]}</p>
      {field("name", f.name, "text", "name")}
      {field("email", f.email, "email", "email")}
      {field("phone", f.phone, "tel", "tel", true)}
      <div>
        <label htmlFor="bc-f-note" className="mb-1.5 block text-[15px] font-semibold">
          {f.note} <span className="bc-muted font-normal">({f.optional})</span>
        </label>
        <textarea id="bc-f-note" name="note" rows={3} maxLength={2000} className="bc-input" />
      </div>
      {/* Spam trap: hidden from people, filled in by bots. */}
      <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {errors.modules ? <p className="text-[14px] font-medium text-[#b42d26]">{errors.modules}</p> : null}
      {state.status === "error" ? (
        <p role="alert" className="rounded-xl bg-[var(--bad-wash)] px-4 py-3 text-[15px] text-[#8f231d]">
          {f.errors[state.error]}
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
        <button type="button" className="bc-btn bc-btn-line" onClick={onBack}>
          {copy.sheet.back}
        </button>
        <button type="submit" className="bc-btn bc-btn-gold" disabled={state.status === "sending"} aria-busy={state.status === "sending"}>
          {state.status === "sending" ? f.sending : f.submit}
        </button>
      </div>
    </form>
  );
}
