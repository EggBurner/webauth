import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/auth/password";
import { resetPassword } from "@/lib/auth/password-reset";
import { clearSessionCookie } from "@/lib/auth/session-cookie";

// POST /api/auth/password-reset/confirm { token, password }: sets the new
// password from the emailed link. Every existing session ends.

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const { token, password } = (body ?? {}) as { token?: unknown; password?: unknown };
  if (typeof token !== "string" || typeof password !== "string") {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (password.length < MIN_PASSWORD) {
    return Response.json({ errors: { password: `Use at least ${MIN_PASSWORD} characters` } }, { status: 400 });
  }
  if (password.length > MAX_PASSWORD) {
    return Response.json({ errors: { password: `Use at most ${MAX_PASSWORD} characters` } }, { status: 400 });
  }

  if (!(await resetPassword(token, password))) {
    return Response.json({ error: "expired" }, { status: 410 });
  }
  // This browser's session ended with the reset; drop its cookie now.
  await clearSessionCookie();
  return Response.json({ ok: true });
}
