// Filter and sort options for /audits. Shared by the page (labels, URL
// parsing) and the query in lib/dashboard.ts. Values are what appears in the URL.

export const TIME_RANGES = [
  { value: "", label: "Any time", days: null },
  { value: "7d", label: "Last 7 days", days: 7 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "90d", label: "Last 90 days", days: 90 },
  { value: "1y", label: "Last 12 months", days: 365 },
] as const;

// Bands match lib/score.ts bandOf (Lighthouse: 0-49 / 50-89 / 90-100).
export const SCORE_FILTERS = [
  { value: "", label: "All scores" },
  { value: "good", label: "Good (90-100)" },
  { value: "ok", label: "Could be better (50-89)" },
  { value: "poor", label: "Needs work (0-49)" },
  { value: "failed", label: "Failed" },
] as const;

export const SORTS = [
  { value: "", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "score-desc", label: "Highest score" },
  { value: "score-asc", label: "Lowest score" },
  { value: "domain", label: "Domain A-Z" },
  { value: "domain-desc", label: "Domain Z-A" },
] as const;

export type TimeRange = (typeof TIME_RANGES)[number]["value"];
export type ScoreFilter = (typeof SCORE_FILTERS)[number]["value"];
export type Sort = (typeof SORTS)[number]["value"];

export type AuditFilters = {
  query: string;
  range: TimeRange;
  score: ScoreFilter;
  sort: Sort;
  page: number;
};

function pick<T extends { value: string }>(options: readonly T[], value: string | undefined): T["value"] {
  return options.find((o) => o.value === value)?.value ?? "";
}

type Param = string | string[] | undefined;
const first = (v: Param) => (Array.isArray(v) ? v[0] : v);

// Unknown values fall back to the default, so a hand-edited URL never errors.
export function parseAuditFilters(params: Record<string, Param>): AuditFilters {
  return {
    query: (first(params.q) ?? "").trim().slice(0, 100),
    range: pick(TIME_RANGES, first(params.range)),
    score: pick(SCORE_FILTERS, first(params.score)),
    sort: pick(SORTS, first(params.sort)),
    page: Math.max(1, Math.floor(Number(first(params.page)) || 1)),
  };
}

// The /audits URL for a set of filters; defaults are left out.
export function auditsHref(filters: Partial<AuditFilters>): string {
  const sp = new URLSearchParams();
  if (filters.query) sp.set("q", filters.query);
  if (filters.range) sp.set("range", filters.range);
  if (filters.score) sp.set("score", filters.score);
  if (filters.sort) sp.set("sort", filters.sort);
  if (filters.page && filters.page > 1) sp.set("page", String(filters.page));
  const s = sp.toString();
  return s ? `/audits?${s}` : "/audits";
}
