"use client";

import { useRef, useState } from "react";

export type SubmitState =
  | { status: "idle" | "sending" }
  | { status: "success"; ref?: string }
  | { status: "error"; error: "generic" | "notConfigured" | "rateLimited" };

export function useFormSubmit(endpoint: string) {
  const [state, setState] = useState<SubmitState>({ status: "idle" });
  // One id per submission attempt, kept across retries: the server stores the enquiry once.
  const submissionId = useRef<string | null>(null);
  const submit = async (payload: Record<string, unknown>) => {
    setState({ status: "sending" });
    submissionId.current ??= crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The page path helps the team see where an enquiry came from.
        body: JSON.stringify({ page: window.location.pathname, ...payload, submissionId: submissionId.current }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; ref?: string };
      if (res.ok && json.ok) {
        submissionId.current = null;
        return setState({ status: "success", ref: json.ref });
      }
      const error = json.error === "notConfigured" || json.error === "rateLimited" ? json.error : "generic";
      setState({ status: "error", error });
    } catch {
      setState({ status: "error", error: "generic" });
    }
  };
  return { state, submit, reset: () => setState({ status: "idle" }) };
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
