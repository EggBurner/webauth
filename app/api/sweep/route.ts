import { timingSafeEqual } from "node:crypto";
import { and, inArray, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { audits, authAttempts } from "@/lib/db/schema";
import { finalizeAudit } from "@/lib/audit/run";

// GET /api/sweep, called every minute by cron-job.org with x-cron-secret
// (or Authorization: Bearer <CRON_SECRET>, which Vercel Cron sends).
//
// - Audits still queued/running after 2 minutes are finalized with whatever
//   checks finished; if none did, the audit fails and its credit is refunded.
//   (The pipeline lives in after(), which can die with its function.)
// - auth_attempts rows older than a day are deleted.

const STUCK_AFTER_MS = 2 * 60 * 1000;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // fail closed
  const given =
    request.headers.get("x-cron-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!authorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });

  const stuck = await db
    .select({ id: audits.id })
    .from(audits)
    .where(
      and(inArray(audits.status, ["queued", "running"]), lt(audits.createdAt, new Date(Date.now() - STUCK_AFTER_MS))),
    )
    .limit(50);

  let finalized = 0;
  for (const { id } of stuck) {
    try {
      await finalizeAudit(id, { timedOut: true });
      finalized++;
    } catch (err) {
      console.error(`sweep: couldn't finalize audit ${id}`, err);
    }
  }

  const deleted = await db
    .delete(authAttempts)
    .where(lt(authAttempts.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)))
    .returning({ id: authAttempts.id });

  return Response.json(
    { stuckAudits: finalized, authAttemptsDeleted: deleted.length },
    { headers: { "Cache-Control": "no-store" } },
  );
}
