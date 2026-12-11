import "server-only";
import { cookies } from "next/headers";
import { signToken, verifyToken } from "./tokens";

export const SESSION_COOKIE = "anl_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

/** httpOnly, Secure in production, SameSite=Lax. The token only proves which email signed in. */
export async function startSession(email: string) {
  const { token, payload } = signToken("session", email, SESSION_TTL_MS);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(payload.x),
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Email of the signed-in student, or null. Access itself is checked separately on every request. */
export async function sessionEmail(): Promise<string | null> {
  const store = await cookies();
  const res = verifyToken("session", store.get(SESSION_COOKIE)?.value);
  return res.ok ? res.payload.e : null;
}
