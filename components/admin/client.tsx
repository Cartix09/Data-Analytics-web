"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { useToast } from "./toast";
import { btn, inputBase, inputCls } from "./ui";

export type ActionResult<T = unknown> = { ok: true; message?: string; data?: T } | { ok: false; error: string; fields?: Record<string, string> };

const FieldErrors = createContext<Record<string, string>>({});
export const useFieldError = (name: string) => useContext(FieldErrors)[name];

/**
 * A form bound to a server action. Shows the outcome as a toast, field
 * errors inline, refreshes the page data on success, and warns before
 * leaving with unsaved changes.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  onSuccess,
  guard = true,
  id,
}: {
  action: (fd: FormData) => Promise<ActionResult>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (r: ActionResult) => void;
  guard?: boolean;
  id?: string;
}) {
  const toast = useToast();
  const router = useRouter();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  return (
    <FieldErrors.Provider value={fields}>
      {guard ? <UnsavedGuard dirty={dirty} /> : null}
      <form
        id={id}
        ref={ref}
        className={className}
        onChange={() => setDirty(true)}
        action={async (fd) => {
          const res = await action(fd);
          if (res.ok) {
            setFields({});
            setDirty(false);
            if (res.message) toast("success", res.message);
            if (resetOnSuccess) ref.current?.reset();
            onSuccess?.(res);
            router.refresh();
          } else {
            setFields(res.fields ?? {});
            toast("error", res.error);
          }
        }}
      >
        {children}
      </form>
    </FieldErrors.Provider>
  );
}

export function SubmitButton({ children, variant = "primary", size = "md", className, pendingLabel = "Saving...", name, value }: { children: ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost"; size?: "sm" | "md"; className?: string; pendingLabel?: string; name?: string; value?: string }) {
  const { pending, data } = useFormStatus();
  const mine = !name || data?.get(name) === value;
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={cn(btn(variant, size), className)}>
      {pending && mine ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {pending && mine ? pendingLabel : children}
    </button>
  );
}

/** Warns before leaving the page (reload, close, or an in-app link) while there are unsaved changes. */
export function UnsavedGuard({ dirty }: { dirty: boolean }) {
  useEffect(() => {
    if (!dirty) return;
    const before = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (!window.confirm("You have unsaved changes. Leave this page and lose them?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", before);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", before);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  return null;
}

/**
 * A button that runs a server action, optionally after a confirmation
 * dialog that says exactly what will happen.
 */
export function ActionButton({
  action,
  children,
  confirm,
  variant = "secondary",
  size = "sm",
  className,
  onDone,
}: {
  action: () => Promise<ActionResult>;
  children: ReactNode;
  confirm?: { title: string; body: ReactNode; confirmLabel: string; danger?: boolean };
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  onDone?: (r: ActionResult) => void;
}) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const run = () =>
    start(async () => {
      dialog.current?.close();
      const res = await action();
      if (res.ok) {
        if (res.message) toast("success", res.message);
        onDone?.(res);
        router.refresh();
      } else toast("error", res.error);
    });
  return (
    <>
      <button type="button" disabled={pending} onClick={() => (confirm ? dialog.current?.showModal() : run())} className={cn(btn(variant, size), className)}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
        {children}
      </button>
      {confirm ? (
        <dialog ref={dialog} className="admin-dialog m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-line bg-white p-0 text-fg shadow-lift" aria-labelledby="confirm-title">
          <div className="p-6">
            <h2 id="confirm-title" className="text-[16.5px] font-semibold">
              {confirm.title}
            </h2>
            <div className="mt-2 text-[14px] leading-relaxed text-fg-muted">{confirm.body}</div>
          </div>
          <div className="flex justify-end gap-2 border-t border-line bg-paper/60 px-6 py-4">
            <button type="button" className={btn("secondary")} onClick={() => dialog.current?.close()} autoFocus>
              Cancel
            </button>
            <button type="button" className={btn(confirm.danger ? "danger" : "primary")} onClick={run}>
              {confirm.confirmLabel}
            </button>
          </div>
        </dialog>
      ) : null}
    </>
  );
}

/** Search box bound to ?q=, debounced, resets paging. */
export function SearchBox({ placeholder = "Search", param = "q" }: { placeholder?: string; param?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get(param) ?? "");
  const timer = useRef<number | undefined>(undefined);
  const push = (v: string) => {
    const q = new URLSearchParams(params.toString());
    if (v) q.set(param, v);
    else q.delete(param);
    q.delete("page");
    router.replace(`${pathname}?${q}`);
  };
  return (
    <label className="relative block w-full sm:w-72">
      <span className="sr-only">{placeholder}</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => push(e.target.value.trim()), 300);
        }}
        className={cn(inputBase, "block h-10 w-full pl-9 pr-3 text-[14.5px]")}
      />
    </label>
  );
}

/** A select bound to a query parameter. */
export function FilterSelect({ param, options, label }: { param: string; options: { value: string; label: string }[]; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        value={params.get(param) ?? ""}
        onChange={(e) => {
          const q = new URLSearchParams(params.toString());
          if (e.target.value) q.set(param, e.target.value);
          else q.delete(param);
          q.delete("page");
          router.replace(`${pathname}?${q}`);
        }}
        className={cn(inputBase, "block h-10 w-full pl-3 pr-8 text-[14.5px] sm:w-auto")}
      >
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={btn("ghost", "sm")}
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => {});
        setDone(true);
        window.setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}

/** Text input that reports its field error from the surrounding ActionForm. */
export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement> & { name: string }) {
  const error = useFieldError(props.name);
  return (
    <>
      <input {...props} id={props.id ?? props.name} aria-invalid={!!error || undefined} className={cn(inputCls, props.className)} />
      {error ? (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
