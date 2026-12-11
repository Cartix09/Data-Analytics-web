"use client";

import { useState } from "react";

export type SubmitState = { status: "idle" | "sending" | "success" } | { status: "error"; error: "generic" | "notConfigured" | "rateLimited" };

export function useFormSubmit(endpoint: string) {
  const [state, setState] = useState<SubmitState>({ status: "idle" });
  const submit = async (payload: Record<string, unknown>) => {
    setState({ status: "sending" });
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && json.ok) return setState({ status: "success" });
      const error = json.error === "notConfigured" || json.error === "rateLimited" ? json.error : "generic";
      setState({ status: "error", error });
    } catch {
      setState({ status: "error", error: "generic" });
    }
  };
  return { state, submit, reset: () => setState({ status: "idle" }) };
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
