import Link from "next/link";
import { FileDown, Lock } from "lucide-react";
import { Spinner } from "@/components/AuthControls";
import { CopyLinkButton } from "@/components/app/CopyLinkButton";
import type { RecentAudit } from "@/lib/dashboard";
import { bandOf } from "@/lib/score";

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
// The year only when it isn't this year (the full history on /audits goes back further).
const dateFormat = {
  format: (d: Date) => (d.getUTCFullYear() === new Date().getUTCFullYear() ? shortDate : longDate).format(d),
};

const link = "rounded-sm text-14 font-semibold text-accent-deep hover:underline";

function ScoreBadge({ score }: { score: number }) {
  const band = bandOf(score);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border border-line bg-wash px-2.5 py-0.5 text-14 font-semibold whitespace-nowrap ${band.text}`}
    >
      <span className="font-mono tabular-nums">{score}</span>
      <span>{band.word}</span>
    </span>
  );
}

function Score({ audit }: { audit: RecentAudit }) {
  if (audit.status === "done" && audit.score !== null) return <ScoreBadge score={audit.score} />;
  // A failed audit gives its credit back (ledger 'refund' row).
  if (audit.status === "failed") return <span className="text-14 text-muted">Refunded</span>;
  return <span className="font-mono text-muted" aria-label="No score yet">-</span>;
}

function Status({ audit }: { audit: RecentAudit }) {
  switch (audit.status) {
    case "done":
      return <span className="text-ink">Done</span>;
    case "failed":
      return <span className="font-semibold text-bad">Failed</span>;
    default:
      return (
        <span className="inline-flex items-center gap-2 font-semibold text-accent-deep">
          <Spinner />
          {audit.status === "queued" ? "Queued" : "Running"}
        </span>
      );
  }
}

function PdfButton({ audit, pro }: { audit: RecentAudit; pro: boolean }) {
  if (!pro)
    return (
      <button
        type="button"
        disabled
        aria-label="PDF export is on Pro"
        title="PDF export is on Pro"
        className="inline-flex size-8 cursor-not-allowed items-center justify-center rounded-sm border border-line bg-wash text-muted"
      >
        <Lock className="size-3.5" strokeWidth={2} aria-hidden="true" />
      </button>
    );
  return (
    <a
      href={`/api/audits/${audit.id}/pdf`}
      title={`Download the PDF for ${audit.domain}`}
      className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-paper px-2.5 text-14 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-wash"
    >
      <FileDown className="size-4" strokeWidth={2} aria-hidden="true" />
      PDF
    </a>
  );
}

function PrimaryAction({ audit }: { audit: RecentAudit }) {
  if (audit.status === "done" && audit.publicSlug)
    return (
      <Link href={`/r/${audit.publicSlug}`} className={link}>
        View report
      </Link>
    );
  if (audit.status === "failed")
    return (
      <Link href={`/audits/${audit.id}`} className="rounded-sm text-14 font-semibold text-muted hover:text-ink">
        Details
      </Link>
    );
  return (
    <Link href={`/audits/${audit.id}`} className={link}>
      View progress
    </Link>
  );
}

export function RecentAudits({
  audits,
  pro,
  empty = { title: "No audits yet", text: "Paste a URL above to run your first one." },
}: {
  audits: RecentAudit[];
  pro: boolean;
  empty?: { title: string; text: string };
}) {
  if (audits.length === 0)
    return (
      <div className="flex flex-col items-center gap-1 rounded-sm border border-line px-6 py-12 text-center">
        <p className="text-16 font-semibold text-ink">{empty.title}</p>
        <p className="text-14 text-muted">{empty.text}</p>
      </div>
    );

  const shareable = (a: RecentAudit) => a.status === "done" && a.publicSlug;

  return (
    <>
      {/* Phones: one card per audit. */}
      <ul className="flex flex-col gap-3 sm:hidden">
        {audits.map((audit) => (
          <li key={audit.id} className="flex flex-col gap-3 rounded-sm border border-line p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-16 font-semibold text-ink">{audit.domain}</span>
              <span className="shrink-0 text-14 text-muted">{dateFormat.format(audit.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-14">
              <Score audit={audit} />
              <Status audit={audit} />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
              {shareable(audit) ? <CopyLinkButton path={`/r/${audit.publicSlug}`} label /> : <span />}
              <PrimaryAction audit={audit} />
            </div>
          </li>
        ))}
      </ul>

      {/* Tablet and up: table. */}
      <div className="hidden overflow-x-auto rounded-sm border border-line sm:block">
        <table className="w-full border-collapse text-left text-14">
          <thead>
            <tr className="border-b border-line bg-wash text-muted">
              <th scope="col" className="py-3 pr-4 pl-5 font-semibold">Site</th>
              <th scope="col" className="px-4 py-3 font-semibold">Score</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Date</th>
              <th scope="col" className="py-3 pr-5 pl-4 text-right font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {audits.map((audit) => (
              <tr key={audit.id} className="h-14 transition-colors duration-150 ease-out hover:bg-wash">
                <td className="py-2 pr-4 pl-5">
                  <span className="font-mono font-semibold text-ink">{audit.domain}</span>
                </td>
                <td className="px-4 py-2">
                  <Score audit={audit} />
                </td>
                <td className="px-4 py-2 whitespace-nowrap">
                  <Status audit={audit} />
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-muted">{dateFormat.format(audit.createdAt)}</td>
                <td className="py-2 pr-5 pl-4">
                  <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                    <span className="mr-1">
                      <PrimaryAction audit={audit} />
                    </span>
                    {shareable(audit) && (
                      <>
                        <CopyLinkButton path={`/r/${audit.publicSlug}`} />
                        <PdfButton audit={audit} pro={pro} />
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
