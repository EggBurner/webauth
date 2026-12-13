import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { auditChecks, audits, creditLedger } from "@/lib/db/schema";
import { buildReport } from "@/lib/audit/report";
import type { AuditReport } from "@/lib/audit/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[A-Za-z0-9_-]{6,64}$/;

const auditColumns = {
  id: audits.id,
  url: audits.url,
  domain: audits.domain,
  status: audits.status,
  score: audits.score,
  publicSlug: audits.publicSlug,
  createdAt: audits.createdAt,
  branding: audits.branding,
};

async function checksFor(auditId: string) {
  return db
    .select({
      kind: auditChecks.kind,
      status: auditChecks.status,
      result: auditChecks.result,
      durationMs: auditChecks.durationMs,
      error: auditChecks.error,
    })
    .from(auditChecks)
    .where(eq(auditChecks.auditId, auditId));
}

export type OwnerReport = AuditReport & { refunded: boolean };

// The owner's view of an audit, at any stage. Null when it doesn't exist or
// belongs to someone else (the caller answers 404 either way).
export async function getOwnerReport(userId: string, auditId: string): Promise<OwnerReport | null> {
  if (!UUID.test(auditId)) return null;
  const [audit] = await db
    .select(auditColumns)
    .from(audits)
    .where(and(eq(audits.id, auditId), eq(audits.userId, userId)))
    .limit(1);
  if (!audit) return null;

  const [checks, refunds] = await Promise.all([
    checksFor(audit.id),
    audit.status === "failed"
      ? db
          .select({ id: creditLedger.id })
          .from(creditLedger)
          .where(and(eq(creditLedger.auditId, audit.id), eq(creditLedger.reason, "refund")))
          .limit(1)
      : Promise.resolve([]),
  ]);
  return { ...buildReport(audit, checks), refunded: refunds.length > 0 };
}

// A finished report by its public link. Anyone with the link can open it.
export async function getPublicReport(slug: string): Promise<AuditReport | null> {
  if (!SLUG.test(slug)) return null;
  const [audit] = await db
    .select(auditColumns)
    .from(audits)
    .where(and(eq(audits.publicSlug, slug), eq(audits.status, "done")))
    .limit(1);
  if (!audit) return null;
  return buildReport(audit, await checksFor(audit.id));
}
