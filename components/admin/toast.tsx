"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { cn } from "@/lib/cn";

type Toast = { id: number; tone: "success" | "error"; text: string };
const Ctx = createContext<(tone: Toast["tone"], text: string) => void>(() => {});

/** Toasts enter and leave from the same corner; errors stay until dismissed. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (tone: Toast["tone"], text: string) => {
      const id = next.current++;
      setToasts((t) => [...t.slice(-3), { id, tone, text }]);
      if (tone === "success") window.setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-[80] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={cn(
              "toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-white px-4 py-3 text-[14px] shadow-lift sm:w-auto sm:min-w-[18rem]",
              t.tone === "error" ? "border-danger/30" : "border-line"
            )}
          >
            {t.tone === "error" ? <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden /> : <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />}
            <span className="flex-1 leading-snug">{t.text}</span>
            <button type="button" onClick={() => dismiss(t.id)} className="-m-1 rounded p-1 text-fg-subtle hover:text-fg" aria-label="Dismiss">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

/** Shows a toast passed in the URL (?saved=...) after a redirecting action, then cleans the URL. */
export function FlashToast({ message }: { message?: string }) {
  const toast = useToast();
  useEffect(() => {
    if (!message) return;
    toast("success", message);
    const url = new URL(window.location.href);
    url.searchParams.delete("flash");
    window.history.replaceState(null, "", url);
  }, [message, toast]);
  return null;
}
