import { NextResponse, type NextRequest } from "next/server";
import { clearSessionCookie } from "@/lib/auth/session-cookie";

// GET /api/session-ended: clears a session cookie that no longer matches
// the database (see lib/auth/session-cookie.ts), then opens /signin.
export async function GET(request: NextRequest) {
  await clearSessionCookie();
  return NextResponse.redirect(new URL("/signin", request.nextUrl));
}
