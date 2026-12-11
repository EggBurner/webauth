import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { authAttempts, passwordResetTokens, users } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { attemptsSince } from "@/lib/auth/rate-limit";
import { grantSignupBonus } from "@/lib/credits";
import { appUrl, sendEmail } from "@/lib/email/mailer";
import { passwordResetEmail } from "@/lib/email/templates";

// Password reset (docs/WebAuth-Architecture.md, section 7): a random 32-byte
// token goes in the link, only its SHA-256 hash is stored, it expires after
// 1 hour and works once. A reset bumps users.session_version, which ends
// every existing session (checked in the jwt callback in auth.ts).

const TTL_MS = 60 * 60 * 1000;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_EMAIL = 3; // per hour, as for verification resends
const MAX_PER_IP = 10; // per hour, so one client can't mail many addresses

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Every request counts, whether or not the email has an account, so the
// limit itself doesn't reveal which emails exist.
export async function isResetLimited(email: string, ip: string | null) {
  const [byEmail, byIp] = await Promise.all([
    attemptsSince("password_reset", email, WINDOW_MS),
    ip ? attemptsSince("password_reset", `ip:${ip}`, WINDOW_MS) : 0,
  ]);
  return byEmail >= MAX_PER_EMAIL || byIp >= MAX_PER_IP;
}

export async function recordResetRequest(email: string, ip: string | null) {
  const rows: (typeof authAttempts.$inferInsert)[] = [{ kind: "password_reset", key: email }];
  if (ip) rows.push({ kind: "password_reset", key: `ip:${ip}` });
  await db.insert(authAttempts).values(rows);
}

// Emails a reset link if the email has an account; does nothing otherwise.
// Google-only accounts get one too: the link proves they own the address,
// and the new password works alongside Google sign-in.
export async function sendPasswordReset(email: string) {
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (!user) return;

  const token = randomBytes(32).toString("base64url");
  await db.insert(passwordResetTokens).values({
    tokenHash: hashToken(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + TTL_MS),
  });
  await sendEmail(passwordResetEmail(email, appUrl(`/reset-password?token=${encodeURIComponent(token)}`)));
}

// Read-only check so /reset-password can say "expired" before the user types.
export async function isResetTokenUsable(token: string) {
  if (!token || token.length > 100) return false;
  const [row] = await db
    .select({ userId: passwordResetTokens.userId })
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, hashToken(token)),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return Boolean(row);
}

// Uses up the token and sets the new password. False if the token is
// unknown, used or expired.
export async function resetPassword(token: string, password: string): Promise<boolean> {
  if (!token || token.length > 100) return false;
  // Hash first: argon2 is slow and shouldn't run inside the transaction.
  const passwordHash = await hashPassword(password);
  const now = new Date();

  const userId = await db.transaction(async (tx) => {
    const [used] = await tx
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(
        and(
          eq(passwordResetTokens.tokenHash, hashToken(token)),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now),
        ),
      )
      .returning({ userId: passwordResetTokens.userId });
    if (!used) return null;

    // Any other reset links sent before this one stop working too.
    await tx
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(and(eq(passwordResetTokens.userId, used.userId), isNull(passwordResetTokens.usedAt)));

    // Opening the emailed link proves the address, so an unverified
    // account counts as verified from here on.
    await tx
      .update(users)
      .set({
        passwordHash,
        sessionVersion: sql`${users.sessionVersion} + 1`,
        emailVerified: sql`coalesce(${users.emailVerified}, ${now})`,
      })
      .where(eq(users.id, used.userId));
    return used.userId;
  });
  if (!userId) return false;

  // Idempotent; a no-op if the account already had its free audits.
  await grantSignupBonus(userId);
  return true;
}
