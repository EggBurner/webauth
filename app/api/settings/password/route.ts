import { eq, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { MAX_PASSWORD, MIN_PASSWORD, hashPassword, verifyPassword } from "@/lib/auth/password";
import { clientIp, isSignInLimited, recordFailedSignIn } from "@/lib/auth/rate-limit";
import { clearSessionCookie } from "@/lib/auth/session-cookie";

// POST /api/settings/password { currentPassword, newPassword }: changes the
// password of an account that has one. Like a reset, it bumps
// session_version, which ends every session including this one, so the
// user signs in again with the new password.
//
// Wrong current passwords count toward the sign-in limit (5 per email,
// 20 per IP, per 15 minutes), so this can't be used to guess the password
// faster than the sign-in form.
//
// Accounts without a password (Google only) set one with the emailed link
// from /forgot-password instead, which proves they own the address.

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Sign in first." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const { currentPassword, newPassword } = (body ?? {}) as { currentPassword?: unknown; newPassword?: unknown };
  if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (newPassword.length < MIN_PASSWORD) {
    return Response.json({ errors: { newPassword: `Use at least ${MIN_PASSWORD} characters` } }, { status: 400 });
  }
  if (newPassword.length > MAX_PASSWORD || currentPassword.length > MAX_PASSWORD) {
    return Response.json({ errors: { newPassword: `Use at most ${MAX_PASSWORD} characters` } }, { status: 400 });
  }

  const [user] = await db
    .select({ email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!user.passwordHash) {
    return Response.json(
      { error: "This account has no password yet. Use the emailed link to set one." },
      { status: 409 },
    );
  }

  const ip = clientIp(request.headers);
  if (await isSignInLimited(user.email, ip)) {
    return Response.json({ error: "Too many attempts, try again later." }, { status: 429 });
  }
  if (!(await verifyPassword(user.passwordHash, currentPassword))) {
    await recordFailedSignIn(user.email, ip);
    return Response.json({ errors: { currentPassword: "That's not your current password" } }, { status: 400 });
  }
  if (currentPassword === newPassword) {
    return Response.json(
      { errors: { newPassword: "Choose a password different from the current one" } },
      { status: 400 },
    );
  }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(newPassword), sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(eq(users.id, userId));
  await clearSessionCookie();
  return Response.json({ next: "/signin?reset=done" });
}
