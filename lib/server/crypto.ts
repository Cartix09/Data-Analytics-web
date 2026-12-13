import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Random identifiers and secrets. */
export const newId = () => crypto.randomUUID();
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * Keyed hash for tokens and rate-limit keys. With AUTH_SECRET set, a copy of
 * the database alone cannot be used to forge or look up sign-in tokens.
 */
export function keyedHash(value: string, purpose: string): string {
  const secret = process.env.AUTH_SECRET ?? "";
  return createHmac("sha256", `${purpose}:${secret}`).update(value).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
