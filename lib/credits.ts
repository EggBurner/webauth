import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { creditLedger } from "@/lib/db/schema";
import { FREE_AUDITS } from "@/lib/pricing";

// Gives a user their free audits. Call it only once the email is verified
// (Google sign-in, or the verification link), so throwaway addresses can't
// farm them. Safe to call any number of times: the partial unique index
// credit_ledger_signup_bonus_idx allows one signup_bonus row per user.
export async function grantSignupBonus(userId: string) {
  await db
    .insert(creditLedger)
    .values({ userId, delta: FREE_AUDITS, reason: "signup_bonus" })
    .onConflictDoNothing({
      target: creditLedger.userId,
      where: sql`${creditLedger.reason} = 'signup_bonus'`,
    });
}
