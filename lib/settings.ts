import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { accounts, users } from "@/lib/db/schema";

// What /settings shows about the signed-in user. Never includes the
// password hash, only whether there is one.

export type TeamSize = NonNullable<(typeof users.$inferSelect)["teamSize"]>;

export type AccountSettings = {
  name: string | null;
  email: string;
  emailVerified: boolean;
  companyName: string | null;
  companyAddress: string | null;
  teamSize: TeamSize | null;
  hasPassword: boolean;
  hasGoogle: boolean;
  createdAt: string; // ISO
};

export async function getAccountSettings(userId: string): Promise<AccountSettings | null> {
  const [[user], [google]] = await Promise.all([
    db
      .select({
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        companyName: users.companyName,
        companyAddress: users.companyAddress,
        teamSize: users.teamSize,
        passwordHash: users.passwordHash,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1),
    db
      .select({ id: accounts.providerAccountId })
      .from(accounts)
      .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")))
      .limit(1),
  ]);
  if (!user) return null;

  return {
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified !== null,
    companyName: user.companyName,
    companyAddress: user.companyAddress,
    teamSize: user.teamSize,
    hasPassword: user.passwordHash !== null,
    hasGoogle: Boolean(google),
    createdAt: user.createdAt.toISOString(),
  };
}
