import { after } from "next/server";
import { EMAIL } from "@/components/AuthControls";
import { normalizeEmail } from "@/lib/auth/password";
import { isResetLimited, recordResetRequest, sendPasswordReset } from "@/lib/auth/password-reset";
import { clientIp } from "@/lib/auth/rate-limit";

// POST /api/auth/password-reset { email }: asks for a reset link.
// The answer is the same whether or not the email has an account, and the
// email goes out after the response, so timing doesn't tell either.

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const raw = (body as { email?: unknown })?.email;
  const email = typeof raw === "string" ? normalizeEmail(raw) : "";
  if (!EMAIL.test(email) || email.length > 320) {
    return Response.json({ error: "Enter a valid email address" }, { status: 400 });
  }

  const ip = clientIp(request.headers);
  if (await isResetLimited(email, ip)) {
    return Response.json({ error: "Too many requests. Try again in an hour." }, { status: 429 });
  }
  await recordResetRequest(email, ip);

  after(async () => {
    try {
      await sendPasswordReset(email);
    } catch (error) {
      console.error("[password-reset] email failed", error);
    }
  });

  return Response.json({ ok: true });
}
