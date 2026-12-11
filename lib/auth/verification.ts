import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, asc, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { authAttempts, emailVerificationTokens, users } from "@/lib/db/schema";
import { grantSignupBonus } from "@/lib/credits";
import { appUrl, sendEmail } from "@/lib/email/mailer";
import { verificationEmail } from "@/lib/email/templates";
import {
  RESEND_COOLDOWN_SECONDS,
  RESEND_MAX_PER_HOUR,
  VERIFICATION_TTL_HOURS,
} from "@/lib/auth/verification-limits";

// Email verification (docs/WebAuth-Architecture.md, section 7): a random
// 32-byte token goes in the link, only its SHA-256 hash is stored, it expires
// after 24 hours and works once. Opening it sets users.email_verified and
// grants the signup bonus.

const TTL_MS = VERIFICATION_TTL_HOURS * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Creates a fresh token and emails the link. Older links keep working until
// they expire, so opening any of the emails is fine.
export async function sendVerificationEmail(user: { id: string; email: string }) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(emailVerificationTokens).values({
    tokenHash: hashToken(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + TTL_MS),
  });
  const link = appUrl(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
  await sendEmail(verificationEmail(user.email, link));
}

// Seconds until this user may get another verification email; 0 means now.
// Two limits: a cooldown after the last email (sign-up or resend), and at
// most RESEND_MAX_PER_HOUR resends per rolling hour.
export async function resendWaitSeconds(userId: string): Promise<number> {
  const hourAgo = new Date(Date.now() - HOUR_MS);
  const [[latest], resends] = await Promise.all([
    // Tokens have no created_at; it is expires_at minus the TTL.
    db
      .select({ expiresAt: emailVerificationTokens.expiresAt })
      .from(emailVerificationTokens)
      .where(eq(emailVerificationTokens.userId, userId))
      .orderBy(desc(emailVerificationTokens.expiresAt))
      .limit(1),
    db
      .select({ createdAt: authAttempts.createdAt })
      .from(authAttempts)
      .where(
        and(
          eq(authAttempts.kind, "resend_verification"),
          eq(authAttempts.key, userId),
          gt(authAttempts.createdAt, hourAgo),
        ),
      )
      .orderBy(asc(authAttempts.createdAt)),
  ]);

  const now = Date.now();
  let waitMs = 0;
  if (latest) {
    const sentAt = latest.expiresAt.getTime() - TTL_MS;
    waitMs = Math.max(waitMs, sentAt + RESEND_COOLDOWN_SECONDS * 1000 - now);
  }
  if (resends.length >= RESEND_MAX_PER_HOUR) {
    // Free again when the oldest resend in the window is an hour old.
    const oldest = resends[resends.length - RESEND_MAX_PER_HOUR].createdAt.getTime();
    waitMs = Math.max(waitMs, oldest + HOUR_MS - now);
  }
  return Math.max(0, Math.ceil(waitMs / 1000));
}

export async function recordResend(userId: string) {
  await db.insert(authAttempts).values({ kind: "resend_verification", key: userId });
}

export type VerifyOutcome = "verified" | "already" | "expired" | "invalid";

// Uses up a token from a link and grants the free audits. "already" means
// the account was verified before, for example by an email scanner opening
// the link first, so the page can still say it worked.
export async function verifyEmailToken(token: string): Promise<VerifyOutcome> {
  if (!token || token.length > 100) return "invalid";
  const tokenHash = hashToken(token);

  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        userId: emailVerificationTokens.userId,
        expiresAt: emailVerificationTokens.expiresAt,
        usedAt: emailVerificationTokens.usedAt,
        emailVerified: users.emailVerified,
      })
      .from(emailVerificationTokens)
      .innerJoin(users, eq(users.id, emailVerificationTokens.userId))
      .where(eq(emailVerificationTokens.tokenHash, tokenHash))
      .limit(1);

    if (!row) return { outcome: "invalid" as const };
    if (row.emailVerified) return { outcome: "already" as const, userId: row.userId };
    if (row.usedAt) return { outcome: "invalid" as const };
    if (row.expiresAt.getTime() < Date.now()) return { outcome: "expired" as const };

    // Mark used only if still unused, so two clicks at once verify once.
    const used = await tx
      .update(emailVerificationTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(emailVerificationTokens.tokenHash, tokenHash), isNull(emailVerificationTokens.usedAt)))
      .returning({ userId: emailVerificationTokens.userId });
    if (used.length === 0) return { outcome: "already" as const, userId: row.userId };

    await tx
      .update(users)
      .set({ emailVerified: new Date() })
      .where(and(eq(users.id, row.userId), isNull(users.emailVerified)));
    return { outcome: "verified" as const, userId: row.userId };
  });

  // Outside the transaction so a ledger hiccup can't undo the verification.
  // It is idempotent, and /api/onboarding grants it again as a backstop.
  if (result.userId) await grantSignupBonus(result.userId);
  return result.outcome;
}
