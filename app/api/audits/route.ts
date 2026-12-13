import { after } from "next/server";
import { and, count, eq, gt, gte, inArray, sum } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { audits, brandSettings, creditLedger, subscriptions, users, type AuditBranding } from "@/lib/db/schema";
import { brandingSnapshot } from "@/lib/branding";
import { normalizeAuditUrl } from "@/lib/audit-url";
import { checkPublicUrl } from "@/lib/audit/ssrf";
import { runAudit } from "@/lib/audit/run";
import { ACTIVE_STATUSES, PRO_HOURLY_CAP, startOfMonth } from "@/lib/entitlements";
import { FREE_AUDITS, PRO } from "@/lib/pricing";

// POST /api/audits: start an audit. Body: { url }
//
// Checks the session and the URL (including DNS, so private addresses are
// refused before anything is charged), then in one transaction checks the
// plan, inserts the audit and charges 1 credit. Answers { id } straight away;
// the checks run after the response (lib/audit/run.ts) and the browser polls
// GET /api/audits/:id.

// after() runs inside this function's time limit, and PageSpeed can take ~50s.
export const maxDuration = 60;

class Refused extends Error {
  constructor(
    readonly status: number,
    message: string,
    // Lets the form react without matching on the message text.
    readonly code?: "no_credits" | "unverified",
  ) {
    super(message);
  }
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Your session ended. Sign in again to run an audit." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const raw = typeof body === "object" && body && "url" in body && typeof body.url === "string" ? body.url : "";
  if (raw.length > 2048) return Response.json({ error: "That address is too long." }, { status: 400 });

  const normalized = normalizeAuditUrl(raw);
  if (!normalized.url) return Response.json({ error: normalized.error }, { status: 400 });
  const checked = await checkPublicUrl(normalized.url);
  if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });

  const url = checked.url.toString();
  const domain = checked.url.hostname.toLowerCase().replace(/^www\./, "");

  let auditId: string;
  try {
    auditId = await db.transaction(async (tx) => {
      // Lock the user's row so two tabs can't spend the same credit.
      const [user] = await tx
        .select({ emailVerified: users.emailVerified, onboardedAt: users.onboardedAt })
        .from(users)
        .where(eq(users.id, userId))
        .for("update");
      if (!user) throw new Refused(401, "Your session ended. Sign in again to run an audit.");
      if (!user.onboardedAt) throw new Refused(403, "Finish setting up your account first.");

      const [sub] = await tx
        .select({ id: subscriptions.stripeSubId })
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.userId, userId),
            inArray(subscriptions.status, ACTIVE_STATUSES),
            gt(subscriptions.currentPeriodEnd, new Date()),
          ),
        )
        .limit(1);
      const pro = Boolean(sub);

      if (pro) {
        const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const [[hour], [month]] = await Promise.all([
          tx.select({ n: count() }).from(audits).where(and(eq(audits.userId, userId), gte(audits.createdAt, hourAgo))),
          tx.select({ n: count() }).from(audits).where(and(eq(audits.userId, userId), gte(audits.createdAt, startOfMonth()))),
        ]);
        if ((hour?.n ?? 0) >= PRO_HOURLY_CAP) {
          throw new Refused(429, `Pro runs up to ${PRO_HOURLY_CAP} audits an hour. Try again in a few minutes.`);
        }
        if ((month?.n ?? 0) >= PRO.fairUseCap) {
          throw new Refused(429, `You've run this month's ${PRO.fairUseCap} audits. The count resets on the 1st.`);
        }
      } else {
        const [ledger] = await tx
          .select({ balance: sum(creditLedger.delta).mapWith(Number) })
          .from(creditLedger)
          .where(eq(creditLedger.userId, userId));
        if ((ledger?.balance ?? 0) < 1) {
          throw user.emailVerified
            ? new Refused(402, "You're out of audits.", "no_credits")
            : new Refused(402, `Verify your email to get your ${FREE_AUDITS} free audits.`, "unverified");
        }
      }

      // Pro reports carry the agency's branding as it is now (lib/branding.ts).
      let branding: AuditBranding | null = null;
      if (pro) {
        const [brand] = await tx
          .select({
            companyName: brandSettings.companyName,
            logoUrl: brandSettings.logoUrl,
            accentColor: brandSettings.accentColor,
            hideWebauth: brandSettings.hideWebauth,
          })
          .from(brandSettings)
          .where(eq(brandSettings.userId, userId))
          .limit(1);
        if (brand) branding = brandingSnapshot(brand);
      }

      const [audit] = await tx
        .insert(audits)
        .values({ userId, url, domain, branding })
        .returning({ id: audits.id });
      if (!pro) {
        await tx.insert(creditLedger).values({ userId, delta: -1, reason: "audit", auditId: audit.id });
      }
      return audit.id;
    });
  } catch (err) {
    if (err instanceof Refused) return Response.json({ error: err.message, code: err.code }, { status: err.status });
    throw err;
  }

  after(() => runAudit(auditId, url));
  return Response.json({ id: auditId }, { status: 201 });
}
