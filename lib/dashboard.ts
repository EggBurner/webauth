import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { and, count, desc, eq, gt, gte, inArray, sql, sum } from "drizzle-orm";
import { auth } from "@/auth";
import { SESSION_ENDED } from "@/lib/auth/session-cookie";
import { db } from "@/lib/db";
import { audits, creditLedger, subscriptions, users } from "@/lib/db/schema";
import { PRO } from "@/lib/pricing";

// Everything the app shell and dashboard need about the signed-in user.
// Wrapped in cache() so the sidebar, top bar and page share one set of
// queries per request.

export type Account = {
  id: string;
  name: string | null;
  email: string;
  emailVerified: boolean;
  pro: boolean;
  // Credit balance (SUM of the ledger). Meaningless for Pro, which isn't charged.
  balance: number;
  auditsThisMonth: number;
};

// Stripe statuses that still give access. past_due keeps access while
// Stripe retries the card.
const ACTIVE_STATUSES = ["active", "trialing", "past_due"];

function startOfMonth() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export const getAccount = cache(async (): Promise<Account> => {
  // The proxy only checked the cookie; this is the real check.
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(SESSION_ENDED);

  const [[user], [ledger], [sub], [month]] = await Promise.all([
    db
      .select({ name: users.name, email: users.email, emailVerified: users.emailVerified })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1),
    db
      .select({ balance: sum(creditLedger.delta).mapWith(Number) })
      .from(creditLedger)
      .where(eq(creditLedger.userId, userId)),
    db
      .select({ id: subscriptions.stripeSubId })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, userId),
          inArray(subscriptions.status, ACTIVE_STATUSES),
          gt(subscriptions.currentPeriodEnd, new Date()),
        ),
      )
      .limit(1),
    db
      .select({ n: count() })
      .from(audits)
      .where(and(eq(audits.userId, userId), gte(audits.createdAt, startOfMonth()))),
  ]);
  if (!user) redirect(SESSION_ENDED);

  return {
    id: userId,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified !== null,
    pro: Boolean(sub),
    balance: ledger?.balance ?? 0,
    auditsThisMonth: month?.n ?? 0,
  };
});

// What the audit form should let the user do right now.
export type AuditAccess = "ready" | "verify" | "empty" | "capped";

export function auditAccess(account: Account): AuditAccess {
  if (account.pro) return account.auditsThisMonth >= PRO.fairUseCap ? "capped" : "ready";
  if (account.balance > 0) return "ready";
  // Unverified users get their free audits once they verify, so tell them
  // that rather than sending them to buy audits.
  return account.emailVerified ? "empty" : "verify";
}

export type SiteStats = {
  // Over each site's latest finished audit, so re-auditing one site
  // doesn't skew the numbers.
  averageScore: number | null;
  sitesBelow50: number;
  totalAudits: number;
};

export async function getSiteStats(userId: string): Promise<SiteStats> {
  const latestPerSite = db
    .selectDistinctOn([audits.domain], { score: audits.score })
    .from(audits)
    .where(and(eq(audits.userId, userId), eq(audits.status, "done")))
    .orderBy(audits.domain, desc(audits.createdAt))
    .as("latest");

  const [[stats], [total]] = await Promise.all([
    db
      .select({
        average: sql<number | null>`round(avg(${latestPerSite.score}))`.mapWith((v) =>
          v === null ? null : Number(v),
        ),
        below50: sql<number>`count(*) filter (where ${latestPerSite.score} < 50)`.mapWith(Number),
      })
      .from(latestPerSite),
    db.select({ n: count() }).from(audits).where(eq(audits.userId, userId)),
  ]);

  return {
    averageScore: stats?.average ?? null,
    sitesBelow50: stats?.below50 ?? 0,
    totalAudits: total?.n ?? 0,
  };
}

export type RecentAudit = {
  id: string;
  domain: string;
  status: "queued" | "running" | "done" | "failed";
  score: number | null;
  publicSlug: string | null;
  createdAt: Date;
};

export async function getRecentAudits(userId: string, limit = 5): Promise<RecentAudit[]> {
  return db
    .select({
      id: audits.id,
      domain: audits.domain,
      status: audits.status,
      score: audits.score,
      publicSlug: audits.publicSlug,
      createdAt: audits.createdAt,
    })
    .from(audits)
    .where(eq(audits.userId, userId))
    .orderBy(desc(audits.createdAt))
    .limit(limit);
}
