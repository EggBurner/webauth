"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { Spinner } from "@/components/AuthControls";
import { Report } from "@/components/report/Report";
import { CHECK_UNAVAILABLE, isFinal, type AuditReport } from "@/lib/audit/types";

// The owner's audit page. While the checks run it polls GET /api/audits/:id
// every 2 seconds and shows each check as it finishes; once the audit is done
// it shows the report.

type OwnerReport = AuditReport & { refunded: boolean };

const POLL_MS = 2000;

export function AuditView({ initial, pro = false }: { initial: OwnerReport; pro?: boolean }) {
  const router = useRouter();
  const [report, setReport] = useState(initial);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    if (isFinal(report.status)) return;
    let stopped = false;
    let failures = 0;

    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/audits/${report.id}`, { cache: "no-store" });
        if (res.status === 401 || res.status === 404) {
          stopped = true;
          window.clearInterval(timer);
          setLost(true);
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        failures = 0;
        const next: OwnerReport = await res.json();
        if (stopped) return;
        setReport(next);
        if (isFinal(next.status)) {
          window.clearInterval(timer);
          // Refresh the server parts too (the balance in the top bar after a refund).
          router.refresh();
        }
      } catch {
        // A blip; keep polling, but say so if it keeps failing.
        if (++failures >= 5) setLost(true);
      }
    }, POLL_MS);

    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [report.id, report.status, router]);

  if (report.status === "done") return <Report report={report} share pdf={pro} />;

  if (report.status === "failed") {
    // Every check failed on our side, so don't blame the site.
    const ourFault = report.checks.every((c) => c.status === "failed" && c.error === CHECK_UNAVAILABLE);
    return (
      <div className="flex flex-col gap-4">
        <Heading report={report} />
        <div role="alert" className="flex flex-col gap-2 rounded-sm border border-line bg-wash p-4 sm:p-6">
          <p className="text-16 font-semibold text-bad">
            {ourFault ? "Our audit service didn't respond." : "We couldn't audit this site."}
          </p>
          <p className="text-14 text-ink">
            {ourFault
              ? "That's a problem on our side, not with the site. Try again in a few minutes."
              : "None of the checks could reach it. Check that the address opens in your browser and try again."}
            {report.refunded && " The audit was refunded to your balance."}
          </p>
        </div>
        <CheckList report={report} />
        <Link
          href={`/dashboard?url=${encodeURIComponent(report.url)}`}
          className="self-start rounded-sm text-14 font-semibold text-accent-deep hover:underline"
        >
          Try again
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Heading report={report} />
      <p className="text-16 text-muted" aria-live="polite">
        Running the checks. This usually takes under a minute; you can leave this page and come back.
      </p>
      <CheckList report={report} />
      {lost && (
        <p role="alert" className="text-14 font-semibold text-bad">
          We lost touch with the audit. Reload the page to see its progress.
        </p>
      )}
    </div>
  );
}

function Heading({ report }: { report: AuditReport }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line pb-4">
      <p className="text-14 text-muted">Website audit</p>
      <h1 className="truncate font-mono text-28 font-semibold tracking-[-0.01em] text-ink">{report.domain}</h1>
    </div>
  );
}

function CheckList({ report }: { report: AuditReport }) {
  return (
    <ul className="divide-y divide-line rounded-sm border border-line bg-paper">
      {report.checks.map((c) => (
        <li key={c.kind} className="flex items-start justify-between gap-4 px-4 py-3">
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-16 text-ink">{c.label}</span>
            {c.status === "failed" && c.error && <span className="text-14 text-muted">{c.error}</span>}
          </span>
          <span className="flex shrink-0 items-center gap-2 text-14">
            {c.status === "done" && (
              <>
                <span className="font-mono text-muted tabular-nums">
                  {c.durationMs !== null && `${(c.durationMs / 1000).toFixed(1)}s`}
                </span>
                <Check className="size-4 text-good" strokeWidth={2.5} aria-hidden="true" />
                <span className="sr-only">Done</span>
              </>
            )}
            {c.status === "failed" && (
              <>
                <X className="size-4 text-bad" strokeWidth={2.5} aria-hidden="true" />
                <span className="font-semibold text-bad">Failed</span>
              </>
            )}
            {(c.status === "queued" || c.status === "running") && (
              <span className="inline-flex items-center gap-2 font-semibold text-accent-deep">
                <Spinner />
                Running
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
