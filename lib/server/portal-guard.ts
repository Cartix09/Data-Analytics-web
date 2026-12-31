import "server-only";
import { redirect } from "next/navigation";
import { currentUser, type SessionUser } from "./auth";

/** Portal pages: any signed-in person (students, and staff previewing); otherwise the sign-in page. */
export async function requirePortalUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/learn");
  return user;
}
