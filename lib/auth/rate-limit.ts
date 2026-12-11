import "server-only";
import { and, count, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { authAttempts } from "@/lib/db/schema";

// Rate limiting without Redis: every failed attempt is a row in auth_attempts,
// and a limit is a count of rows for (kind, key) inside the window.
// /api/sweep deletes rows older than a day.

type Kind = (typeof authAttempts.$inferInsert)["kind"];

export const SIGNIN_WINDOW_MS = 15 * 60 * 1000;
export const SIGNIN_MAX_PER_EMAIL = 5;
export const SIGNIN_MAX_PER_IP = 20;

export async function attemptsSince(kind: Kind, key: string, windowMs: number) {
  const [row] = await db
    .select({ n: count() })
    .from(authAttempts)
    .where(
      and(
        eq(authAttempts.kind, kind),
        eq(authAttempts.key, key),
        gt(authAttempts.createdAt, new Date(Date.now() - windowMs)),
      ),
    );
  return row?.n ?? 0;
}

export async function isSignInLimited(email: string, ip: string | null) {
  const [byEmail, byIp] = await Promise.all([
    attemptsSince("signin_email", email, SIGNIN_WINDOW_MS),
    ip ? attemptsSince("signin_ip", ip, SIGNIN_WINDOW_MS) : 0,
  ]);
  return byEmail >= SIGNIN_MAX_PER_EMAIL || byIp >= SIGNIN_MAX_PER_IP;
}

export async function recordFailedSignIn(email: string, ip: string | null) {
  const rows: (typeof authAttempts.$inferInsert)[] = [{ kind: "signin_email", key: email }];
  if (ip) rows.push({ kind: "signin_ip", key: ip });
  await db.insert(authAttempts).values(rows);
}

// Vercel sets x-forwarded-for; its first entry is the client.
export function clientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || null;
}
