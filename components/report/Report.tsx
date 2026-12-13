import { ChevronDown, FileDown } from "lucide-react";
import { ScoreRing } from "@/components/ScoreRing";
import { CopyLinkButton } from "@/components/app/CopyLinkButton";
import { brandStyle } from "@/lib/brand-colors";
import { bandOf, verdictFor, type Category } from "@/lib/score";
import { CATEGORIES, CHECK_UNAVAILABLE, SEVERITY_LABELS, type AuditReport, type Finding, type Severity } from "@/lib/audit/types";

// The finished report. Used by the owner's audit page (inside the polling
// client component) and the public /r/[slug] page, so it has no hooks and no
// server-only imports.

const dateFormat = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const severityColor: Record<Severity, string> = {
  critical: "text-bad",
  warning: "text-warn",
  minor: "text-muted",
};

const card = "rounded-sm border border-line bg-paper";
const TOP_FIXES = 5;

// Shown in this order when PageSpeed measured them.
const METRICS: { key: string; label: string }[] = [
  { key: "LCP", label: "Largest paint" },
  { key: "FCP", label: "First paint" },
  { key: "TBT", label: "Blocking time" },
  { key: "CLS", label: "Layout shift" },
  { key: "Speed Index", label: "Speed Index" },
];

function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`shrink-0 rounded-sm border border-line bg-paper px-2 py-0.5 text-14 font-semibold ${severityColor[severity]}`}
    >
      {SEVERITY_LABELS[severity]}
    </span>
  );
}

function FindingRow({ finding }: { finding: Finding }) {
  const summary = (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-16 text-ink">{finding.title}</span>
      {finding.detail && <span className="font-mono text-14 text-muted">{finding.detail}</span>}
    </span>
  );
  if (!finding.fix)
    return (
      <li className="flex items-start justify-between gap-4 py-3">
        {summary}
        <SeverityBadge severity={finding.severity} />
      </li>
    );
  return (
    <li>
      <details className="group py-3">
        <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
          {summary}
          <span className="flex shrink-0 items-center gap-2">
            <SeverityBadge severity={finding.severity} />
            <ChevronDown
              className="size-4 text-muted transition-transform duration-150 ease-out group-open:rotate-180"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
        </summary>
        <p className="mt-2 max-w-[70ch] text-14 text-muted">
          <span className="font-semibold text-ink">How to fix: </span>
          {finding.fix}
        </p>
      </details>
    </li>
  );
}

// The agency's logo and/or name on a white-label report.
export function BrandMark({ companyName, logoUrl }: { companyName?: string | null; logoUrl?: string | null }) {
  if (logoUrl)
    return (
      // A user-uploaded image of unknown size, from Vercel Blob; next/image
      // would need its dimensions and a remotePatterns entry.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt={companyName || "Agency logo"} className="block h-10 w-auto max-w-[220px] object-contain object-left" />
    );
  if (companyName) return <span className="text-20 font-bold text-ink">{companyName}</span>;
  return null;
}

// `share` adds the copy-link button and `pdf` the PDF download (Pro), both
// for the owner's view only.
export function Report({ report, share = false, pdf = false }: { report: AuditReport; share?: boolean; pdf?: boolean }) {
  const measured: Category[] = report.categories
    .filter((c) => c.score !== null)
    .map((c) => ({ name: c.name, weight: c.weight, score: c.score as number }));
  const score = report.score ?? 0;
  const metrics = METRICS.filter((m) => report.metrics[m.key]);
  const top = report.findings.slice(0, TOP_FIXES);
  const failed = report.checks.filter((c) => c.status === "failed");
  const brand = report.branding;
  const branded = Boolean(brand?.logoUrl || brand?.companyName);

  return (
    <article className="flex flex-col gap-6 lg:gap-8" style={brandStyle(brand?.accentColor)}>
      {branded && (
        <div className="flex items-center justify-between gap-4 border-b-4 border-accent pb-4">
          <BrandMark companyName={brand?.companyName} logoUrl={brand?.logoUrl} />
          {brand?.logoUrl && brand.companyName && (
            <span className="hidden text-14 text-muted sm:inline">Prepared by {brand.companyName}</span>
          )}
        </div>
      )}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-14 text-muted">Website audit · {dateFormat.format(new Date(report.createdAt))}</p>
          <h1 className="truncate font-mono text-28 font-semibold tracking-[-0.01em] text-ink">{report.domain}</h1>
          <a
            href={report.url}
            rel="noopener noreferrer nofollow"
            target="_blank"
            className="truncate text-14 text-muted hover:text-ink hover:underline"
          >
            {report.url}
          </a>
        </div>
        {(pdf || (share && report.publicSlug)) && (
          <div className="flex flex-wrap items-center gap-2">
            {pdf && (
              <a
                href={`/api/audits/${report.id}/pdf`}
                className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-paper px-3 py-1 text-14 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-wash"
              >
                <FileDown className="size-4" strokeWidth={2} aria-hidden="true" />
                Download PDF
              </a>
            )}
            {share && report.publicSlug && (
              <div className="rounded-sm border border-line bg-paper px-3 py-1">
                <CopyLinkButton path={`/r/${report.publicSlug}`} label />
              </div>
            )}
          </div>
        )}
      </header>

      {/* Overall score and categories */}
      <section aria-label="Scores" className={`${card} grid grid-cols-1 gap-6 p-4 sm:grid-cols-12 sm:p-6`}>
        <div className="flex items-center gap-4 sm:col-span-5 sm:flex-col sm:items-start sm:justify-center">
          <ScoreRing score={score} animate className="size-24 sm:size-32" />
          <div className="flex flex-col gap-1">
            <p className={`text-16 font-semibold ${bandOf(score).text}`}>{bandOf(score).word}</p>
            <p className="max-w-[40ch] text-14 text-muted">{verdictFor(measured)}</p>
          </div>
        </div>
        <dl className="flex flex-col gap-4 sm:col-span-7 sm:justify-center">
          {report.categories.map((c) => {
            const band = c.score === null ? null : bandOf(c.score);
            return (
              <div key={c.key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-14">
                  <dt>
                    {c.name} <span className="text-muted">· weight {c.weight}%</span>
                  </dt>
                  <dd className={`font-mono font-semibold tabular-nums ${band ? band.text : "text-muted"}`}>
                    {c.score ?? "Not measured"}
                  </dd>
                </div>
                <div className="h-2 bg-wash" aria-hidden="true">
                  {band && <div className={`h-full ${band.fill}`} style={{ width: `${c.score}%` }} />}
                </div>
              </div>
            );
          })}
        </dl>
      </section>

      {metrics.length > 0 && (
        <section aria-labelledby="metrics-title" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="metrics-title" className="text-20 font-bold text-ink">
              Load speed on mobile
            </h2>
            <span className="text-14 text-muted">Measured by Google PageSpeed Insights</span>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {metrics.map((m) => (
              <div key={m.key} className="flex flex-col gap-1 rounded-sm border border-line p-3">
                <dt className="text-14 text-muted">{m.label}</dt>
                <dd className="font-mono text-20 font-semibold tabular-nums text-ink">{report.metrics[m.key]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="top-fixes-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="top-fixes-title" className="text-20 font-bold text-ink">
            Top fixes
          </h2>
          <span className="text-14 text-muted">Ranked by impact on the score</span>
        </div>
        {top.length === 0 ? (
          <p className={`${card} p-4 text-16 text-ink`}>No problems found in the checks that ran.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {top.map((f, i) => (
              <li key={f.id} className="flex items-start gap-3 rounded-sm border border-line bg-wash p-3 sm:p-4">
                <span aria-hidden="true" className="font-mono text-14 font-semibold text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-16 text-ink">{f.title}</span>
                  {f.detail && <span className="font-mono text-14 text-muted">{f.detail}</span>}
                </span>
                <SeverityBadge severity={f.severity} />
              </li>
            ))}
          </ol>
        )}
      </section>

      {report.findings.length > 0 && (
        <section aria-labelledby="all-findings-title" className="flex flex-col gap-4">
          <h2 id="all-findings-title" className="text-20 font-bold text-ink">
            All findings
          </h2>
          {CATEGORIES.map((c) => {
            const items = report.findings.filter((f) => f.category === c.key);
            if (items.length === 0) return null;
            return (
              <div key={c.key} className={`${card} px-4 sm:px-6`}>
                <h3 className="flex items-center justify-between border-b border-line py-3 text-16 font-semibold text-ink">
                  {c.name}
                  <span className="text-14 font-normal text-muted">
                    {items.length} {items.length === 1 ? "finding" : "findings"}
                  </span>
                </h3>
                <ul className="divide-y divide-line">
                  {items.map((f) => (
                    <FindingRow key={f.id} finding={f} />
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      )}

      {failed.length > 0 && (
        <section aria-label="Checks that didn't run" className="flex flex-col gap-1 border-t border-line pt-4 text-14 text-muted">
          {failed.map((c) => (
            <p key={c.kind}>
              <span className="font-semibold text-ink">{c.label}:</span> {c.error ?? CHECK_UNAVAILABLE} Not counted in the
              score.
            </p>
          ))}
        </section>
      )}
    </article>
  );
}
