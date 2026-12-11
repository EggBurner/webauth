import { NextResponse, type NextRequest } from "next/server";
import { verifyEmailToken } from "@/lib/auth/verification";

// GET /api/auth/verify-email?token=...: the link in the verification email.
// Uses up the token, then shows the result on /verify-email. The token never
// reaches the page URL, so it can't leak through history or the Referer.

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";

  let status: string;
  try {
    status = await verifyEmailToken(token);
  } catch (error) {
    console.error("[verify-email] failed", error);
    status = "error";
  }

  const target = new URL("/verify-email", request.nextUrl);
  target.searchParams.set("status", status);
  return NextResponse.redirect(target, { headers: { "Referrer-Policy": "no-referrer" } });
}
