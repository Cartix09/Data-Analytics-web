import "server-only";
import { NextResponse } from "next/server";
import { AccessDeniedError } from "./auth";
import { DatabaseUnavailableError } from "./db";
import { UploadError } from "./media";

/**
 * Wraps a route handler: known errors become clear JSON answers, anything
 * else is logged (without request bodies) and answered with a generic 500.
 * Responses are never stored by shared caches.
 */
export function api<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      const res = await handler(...args);
      if (!res.headers.has("Cache-Control")) res.headers.set("Cache-Control", "private, no-store");
      return res;
    } catch (e) {
      if (e instanceof AccessDeniedError) return NextResponse.json({ ok: false, error: e.message }, { status: 403, headers: { "Cache-Control": "no-store" } });
      if (e instanceof UploadError) return NextResponse.json({ ok: false, error: e.message }, { status: 400, headers: { "Cache-Control": "no-store" } });
      if (e instanceof DatabaseUnavailableError) return NextResponse.json({ ok: false, error: "The database is not available." }, { status: 503, headers: { "Cache-Control": "no-store" } });
      console.error("[api]", (e as Error).message);
      return NextResponse.json({ ok: false, error: "Something went wrong. Try again." }, { status: 500, headers: { "Cache-Control": "no-store" } });
    }
  };
}
