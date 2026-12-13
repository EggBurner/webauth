// Turns audit + audit_checks rows into the report: category scores, the
// weighted overall score and the ranked findings. Pure functions, so the
// finalizer, the API and the pages all compute the same thing.

import {
  CATEGORIES,
  CHECK_KINDS,
  CHECK_LABELS,
  type AuditReport,
  type AuditStatus,
  type CategoryKey,
  type CheckKind,
  type CheckResult,
  type Finding,
  type Severity,
} from "@/lib/audit/types";
import type { AuditBranding } from "@/lib/db/schema";

type AuditRow = {
  id: string;
  url: string;
  domain: string;
  status: AuditStatus;
  score: number | null;
  publicSlug: string | null;
  createdAt: Date;
  branding?: AuditBranding | null;
};

type CheckRow = {
  kind: CheckKind;
  status: AuditStatus;
  result: unknown;
  durationMs: number | null;
  error: string | null;
};

const SEVERITY_RANK: Record<Severity, number> = { critical: 3, warning: 2, minor: 1 };
const WEIGHT = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.weight])) as Record<CategoryKey, number>;

// PageSpeed and the page check both report some of the same problems. The
// page check's wording is plainer, so its finding wins.
const SAME_AS_PAGE: Record<string, string[]> = {
  "psi.document-title": ["page.title-missing"],
  "psi.meta-description": ["page.description-missing"],
  "psi.image-alt": ["page.img-alt"],
  "psi.html-has-lang": ["page.lang"],
  "psi.viewport": ["page.viewport"],
  "psi.is-crawlable": ["page.noindex", "page.robots-blocks-all"],
  "psi.robots-txt": ["page.robots-txt", "page.robots-blocks-all"],
  "psi.canonical": ["page.canonical"],
};

function resultOf(check: CheckRow): CheckResult | null {
  if (check.status !== "done" || !check.result || typeof check.result !== "object") return null;
  return check.result as CheckResult;
}

// Each category's score is the mean of the checks that measured it; null
// when none did (e.g. PageSpeed failed, so no Performance score).
export function categoryScores(checks: CheckRow[]): AuditReport["categories"] {
  return CATEGORIES.map((c) => {
    const values = checks
      .map((check) => resultOf(check)?.scores?.[c.key])
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const score = values.length
      ? Math.round(values.reduce((a, b) => a + Math.min(100, Math.max(0, b)), 0) / values.length)
      : null;
    return { ...c, score };
  });
}

// Weighted overall score over the categories that have a score. Null when
// nothing was measured, which the finalizer treats as a failed audit.
export function overallScore(categories: AuditReport["categories"]): number | null {
  const measured = categories.filter((c) => c.score !== null);
  const total = measured.reduce((sum, c) => sum + c.weight, 0);
  if (total === 0) return null;
  return Math.round(measured.reduce((sum, c) => sum + (c.score as number) * c.weight, 0) / total);
}

export function rankedFindings(checks: CheckRow[]): Finding[] {
  const all = checks.flatMap((c) => resultOf(c)?.findings ?? []).filter((f) => f && f.title && WEIGHT[f.category]);
  const ids = new Set(all.map((f) => f.id));
  return all
    .filter((f) => !(SAME_AS_PAGE[f.id] ?? []).some((id) => ids.has(id)))
    .sort(
      (a, b) =>
        SEVERITY_RANK[b.severity] * WEIGHT[b.category] - SEVERITY_RANK[a.severity] * WEIGHT[a.category] ||
        SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity],
    );
}

export function buildReport(audit: AuditRow, checks: CheckRow[]): AuditReport {
  const byKind = new Map(checks.map((c) => [c.kind, c]));
  const categories = categoryScores(checks);
  const psi = byKind.get("psi");
  const metrics = (resultOf(psi ?? ({} as CheckRow))?.data?.metrics ?? {}) as Record<string, string>;

  return {
    id: audit.id,
    url: audit.url,
    domain: audit.domain,
    status: audit.status,
    score: audit.score,
    publicSlug: audit.publicSlug,
    createdAt: audit.createdAt.toISOString(),
    categories,
    findings: rankedFindings(checks),
    metrics,
    // Always all four, in a fixed order, even before their rows exist.
    checks: CHECK_KINDS.map((kind) => {
      const c = byKind.get(kind);
      return {
        kind,
        label: CHECK_LABELS[kind],
        status: c?.status ?? "queued",
        error: c?.error ?? null,
        durationMs: c?.durationMs ?? null,
      };
    }),
    branding: audit.branding ?? null,
  };
}
