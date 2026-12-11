import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { recordResend, resendWaitSeconds, sendVerificationEmail } from "@/lib/auth/verification";
import { RESEND_COOLDOWN_SECONDS, type ResendResult } from "@/lib/auth/verification-limits";

// POST /api/auth/verify-email/resend: emails the signed-in user a new link.
// Limited to one email per RESEND_COOLDOWN_SECONDS and RESEND_MAX_PER_HOUR
// resends per rolling hour. Every answer carries retryAfter (seconds), which
// the "Resend link" buttons count down from.

const json = (body: ResendResult, status = 200) =>
  Response.json(body, {
    status,
    headers: body.retryAfter ? { "Retry-After": String(body.retryAfter) } : undefined,
  });

export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return json({ ok: false, error: "signed_out" }, 401);

  const [user] = await db
    .select({ email: users.email, emailVerified: users.emailVerified })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) return json({ ok: false, error: "signed_out" }, 401);
  if (user.emailVerified) return json({ ok: false, error: "verified" }, 409);

  const wait = await resendWaitSeconds(userId);
  if (wait > 0) return json({ ok: false, error: "rate_limited", retryAfter: wait }, 429);

  // Counted before sending, so a failing mail server can't be retried in a loop.
  await recordResend(userId);
  try {
    await sendVerificationEmail({ id: userId, email: user.email });
  } catch (error) {
    console.error("[resend-verification] send failed", error);
    return json({ ok: false, error: "send_failed", retryAfter: RESEND_COOLDOWN_SECONDS }, 502);
  }

  // The next wait: the cooldown, or longer if that used up the hourly limit.
  return json({ ok: true, retryAfter: await resendWaitSeconds(userId) });
}
