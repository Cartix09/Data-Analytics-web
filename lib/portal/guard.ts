import "server-only";
import { redirect } from "next/navigation";
import { sessionEmail } from "@/lib/auth/session";
import { portalMode } from "./config";

/** Every portal page calls this first: no valid session (or portal off) means back to sign-in. */
export async function requireStudent(): Promise<string> {
  if (portalMode() === "off") redirect("/learn");
  const email = await sessionEmail();
  if (!email) redirect("/learn");
  return email;
}
