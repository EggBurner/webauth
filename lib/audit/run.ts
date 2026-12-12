import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { auditChecks, audits, creditLedger } from "@/lib/db/schema";
import { categoryScores, overallScore } from "@/lib/audit/report";
import { CHECK_KINDS, CHECK_UNAVAILABLE, type CheckKind, type CheckResult } from "@/lib/audit/types";

// The audit pipeline: POST /api/audits calls runAudit() inside after(). It
// calls the four Go check functions in parallel, stores each answer as it
// arrives (so the progress page fills in), then finalizes. If this process
// dies part way, /api/sweep finalizes the audit with what it has.

// The Go functions stop themselves earlier (pkg/checks: psi 50s, others
// 20-25s); these are the outer limits. POST /api/audits has maxDuration 60.
const TIMEOUT_MS: Record<CheckKind, number> = { psi: 55_000, page: 30_000, links: 30_000, security: 30_000 };

// Where the Go functions live. Locally `next dev` doesn't serve them, so
// CHECKS_URL points at `go run ./cmd/checks-dev`. On Vercel, production uses
// the production domain (deployment URLs sit behind Deployment Protection),
// previews their own URL plus the protection bypass secret if one is set.
function checksBaseUrl(): string {
  if (process.env.CHECKS_URL) return process.env.CHECKS_URL.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function checkHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-internal-secret": process.env.INTERNAL_SECRET ?? "",
  };
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET && process.env.VERCEL_ENV !== "production") {
    headers["x-vercel-protection-bypass"] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  }
  return headers;
}

export async function runAudit(auditId: string, url: string) {
  try {
    await db
      .update(audits)
      .set({ status: "running" })
      .where(and(eq(audits.id, auditId), eq(audits.status, "queued")));
    await db
      .insert(auditChecks)
      .values(CHECK_KINDS.map((kind) => ({ auditId, kind, status: "running" as const })))
      .onConflictDoNothing();

    await Promise.all(CHECK_KINDS.map((kind) => runCheck(auditId, kind, url)));
  } catch (err) {
    console.error(`audit ${auditId}: pipeline error`, err);
  }
  await finalizeAudit(auditId);
}

async function runCheck(auditId: string, kind: CheckKind, url: string) {
  const started = Date.now();
  let update: { status: "done" | "failed"; result?: CheckResult; error?: string };

  if (!process.env.INTERNAL_SECRET) {
    console.error("INTERNAL_SECRET is not set; the Go checks will refuse every call");
  }
  try {
    const res = await fetch(`${checksBaseUrl()}/api/checks/${kind}`, {
      method: "POST",
      headers: checkHeaders(),
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(TIMEOUT_MS[kind]),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => null)) as { result?: unknown; error?: string } | null;
    const result = res.ok ? parseResult(body?.result) : null;
    if (result) {
      update = { status: "done", result };
    } else if (res.status === 422 && body?.error) {
      // The site's fault (unreachable, not HTML, ...): the message is for the user.
      update = { status: "failed", error: body.error.slice(0, 300) };
    } else {
      console.error(`audit ${auditId}: ${kind} check answered HTTP ${res.status}`, body?.error);
      update = { status: "failed", error: CHECK_UNAVAILABLE };
    }
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    if (!timedOut) console.error(`audit ${auditId}: ${kind} check call failed`, err);
    update = {
      status: "failed",
      error: timedOut ? "This check took too long and was skipped." : CHECK_UNAVAILABLE,
    };
  }

  await db
    .update(auditChecks)
    .set({ ...update, durationMs: Date.now() - started })
    .where(and(eq(auditChecks.auditId, auditId), eq(auditChecks.kind, kind), eq(auditChecks.status, "running")));
}

// Light shape check of what the Go function sent before it is stored.
function parseResult(value: unknown): CheckResult | null {
  if (!value || typeof value !== "object") return null;
  const r = value as CheckResult;
  if (!r.scores || typeof r.scores !== "object" || !Array.isArray(r.findings)) return null;
  return r;
}

const newSlug = () => randomBytes(9).toString("base64url"); // 12 URL-safe characters

// Sets the final status and score once every check has answered. With
// timedOut (from /api/sweep), checks still running are given up on first.
// An audit where nothing could be measured fails and its credit is refunded.
// Safe to call more than once: only the call that moves the audit out of
// queued/running does anything, and refunds are unique per audit.
export async function finalizeAudit(auditId: string, { timedOut = false } = {}) {
  if (timedOut) {
    await db
      .update(auditChecks)
      .set({ status: "failed", error: "This check didn't finish in time and was skipped." })
      .where(and(eq(auditChecks.auditId, auditId), inArray(auditChecks.status, ["queued", "running"])));
  }

  const checks = await db
    .select({ kind: auditChecks.kind, status: auditChecks.status, result: auditChecks.result })
    .from(auditChecks)
    .where(eq(auditChecks.auditId, auditId));
  if (!timedOut && checks.some((c) => c.status === "queued" || c.status === "running")) return;

  const score = overallScore(categoryScores(checks.map((c) => ({ ...c, durationMs: null, error: null }))));

  await db.transaction(async (tx) => {
    const [audit] = await tx
      .update(audits)
      .set(score === null ? { status: "failed" } : { status: "done", score, publicSlug: newSlug() })
      .where(and(eq(audits.id, auditId), inArray(audits.status, ["queued", "running"])))
      .returning({ userId: audits.userId });
    if (!audit || score !== null) return;

    // Pro audits aren't charged, so only refund when there is a charge.
    const [charge] = await tx
      .select({ id: creditLedger.id })
      .from(creditLedger)
      .where(and(eq(creditLedger.auditId, auditId), eq(creditLedger.reason, "audit")))
      .limit(1);
    if (charge) {
      await tx
        .insert(creditLedger)
        .values({ userId: audit.userId, delta: 1, reason: "refund", auditId })
        .onConflictDoNothing();
    }
  });
}
