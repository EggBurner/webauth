import { eq, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { clearSessionCookie } from "@/lib/auth/session-cookie";

// POST /api/settings/sign-out-everywhere: ends every session of this
// account, on every device, by bumping session_version (checked in the jwt
// callback in auth.ts). This browser is signed out too.

export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Sign in first." }, { status: 401 });

  await db
    .update(users)
    .set({ sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(eq(users.id, userId));
  await clearSessionCookie();
  return Response.json({ next: "/signin?signedout=everywhere" });
}
