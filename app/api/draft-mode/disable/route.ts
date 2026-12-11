import { draftMode } from "next/headers";
import { NextResponse } from "next/server";

/** Leaves preview mode and returns to the published site. */
export async function GET(req: Request) {
  (await draftMode()).disable();
  return NextResponse.redirect(new URL("/", req.url));
}
