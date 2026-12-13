// Shapes shared by the audit API, the report pages and the Go checks
// (pkg/checks/checks.go). Safe to import from client components.

import type { AuditBranding } from "@/lib/db/schema";

export const CHECK_KINDS = ["psi", "page", "links", "security"] as const;
export type CheckKind = (typeof CHECK_KINDS)[number];

export const CHECK_LABELS: Record<CheckKind, string> = {
  psi: "PageSpeed Insights",
  page: "Page and SEO basics",
  links: "Broken links",
  security: "HTTPS and security headers",
};

export type CategoryKey = "performance" | "seo" | "accessibility" | "security";

// Score model (architecture doc, section 4). Weights add up to 100.
export const CATEGORIES: { key: CategoryKey; name: string; weight: number }[] = [
  { key: "performance", name: "Performance", weight: 35 },
  { key: "seo", name: "SEO", weight: 25 },
  { key: "accessibility", name: "Accessibility", weight: 20 },
  { key: "security", name: "Security", weight: 20 },
];

export type Severity = "critical" | "warning" | "minor";

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: "Critical",
  warning: "Should fix",
  minor: "Minor",
};

export type Finding = {
  id: string;
  category: CategoryKey;
  severity: Severity;
  title: string;
  detail?: string;
  fix?: string;
};

// What a Go check answers with, stored in audit_checks.result.
export type CheckResult = {
  scores: Partial<Record<CategoryKey, number>>;
  findings: Finding[];
  data?: Record<string, unknown>;
};

export type AuditStatus = "queued" | "running" | "done" | "failed";

// Everything the report and progress views show. Built by lib/audit/report.ts.
export type AuditReport = {
  id: string;
  url: string;
  domain: string;
  status: AuditStatus;
  score: number | null;
  publicSlug: string | null;
  createdAt: string; // ISO
  categories: { key: CategoryKey; name: string; weight: number; score: number | null }[];
  findings: Finding[]; // ranked, most important first
  metrics: Record<string, string>; // Core Web Vitals from PageSpeed, display values
  checks: { kind: CheckKind; label: string; status: AuditStatus; error: string | null; durationMs: number | null }[];
  // Pro white-label branding copied in when the audit started; null = WebAuth.
  branding: AuditBranding | null;
};

// Stored as a check's error when our side failed (the Go function didn't
// answer, or answered with an error that isn't about the site).
export const CHECK_UNAVAILABLE = "This check couldn't run.";

export const isFinal = (status: AuditStatus) => status === "done" || status === "failed";
