import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Mail } from "lucide-react";
import { firstParam } from "@/components/AuthShell";
import { CheckoutNotice } from "@/components/app/CheckoutNotice";
import { FirstRunBanner } from "@/components/app/FirstRunBanner";
import { NewAuditForm } from "@/components/app/NewAuditForm";
import { RecentAudits } from "@/components/app/RecentAudits";
import { auditAccess, getAccount, getRecentAudits, getSiteStats } from "@/lib/dashboard";
import { ResendVerification } from "@/components/ResendVerification";
import { resendWaitSeconds } from "@/lib/auth/verification";
import { FREE_AUDITS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Dashboard: WebAuth",
  robots: { index: false },
};

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <main className="flex w-full max-w-[1120px] flex-1 flex-col gap-6 px-5 py-6 lg:gap-8 lg:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-28 font-bold tracking-[-0.01em] text-ink">Dashboard</h1>
        <p className="text-16 text-muted">Paste a URL to run an audit.</p>
      </div>

      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const account = await getAccount();
  const [stats, recent, params] = await Promise.all([
    getSiteStats(account.id),
    getRecentAudits(account.id),
    searchParams,
  ]);
  const access = auditAccess(account);

  return (
    <>
      {/* Checkout for a pack bought from the audit form comes back here. */}
      <CheckoutNotice status={firstParam(params.checkout)} plan={firstParam(params.plan)} />
      {access === "verify" && (
        <div className="flex items-start gap-2.5 rounded-sm border border-line bg-wash px-4 py-3 text-14 text-ink">
          <Mail className="mt-0.5 size-4 shrink-0 text-warn" strokeWidth={2} aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <p>
              <span className="font-semibold">Verify your email to get {FREE_AUDITS} free audits.</span>{" "}
              We sent a link to <span className="font-mono">{account.email}</span>.
            </p>
            <div className="shrink-0">
              <ResendVerification initialWait={await resendWaitSeconds(account.id)} />
            </div>
          </div>
        </div>
      )}
      {access === "ready" && !account.pro && stats.totalAudits === 0 && (
        <FirstRunBanner audits={account.balance} />
      )}

      {/* The landing page passes ?url= through sign-up, so the site they typed is ready to run. */}
      <NewAuditForm access={access} pro={account.pro} initialUrl={firstParam(params.url)} />

      <section aria-label="Summary" className="-mx-5 lg:mx-0">
        <dl className="flex gap-3 overflow-x-auto px-5 pb-1 sm:grid sm:grid-cols-3 lg:gap-6 lg:px-0">
          <Stat label="Audits this month" value={account.auditsThisMonth} note="Since the 1st" />
          <Stat label="Average score" value={stats.averageScore} note="Latest audit of each site" />
          <Stat
            label="Sites below 50"
            value={stats.averageScore === null ? null : stats.sitesBelow50}
            note="Need attention"
            alert={stats.sitesBelow50 > 0}
          />
        </dl>
      </section>

      <section aria-labelledby="recent-audits" className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="recent-audits" className="text-20 font-bold text-ink">
            Recent audits
          </h2>
          {stats.totalAudits > recent.length && (
            <Link href="/audits" className="rounded-sm text-14 font-semibold text-accent-deep hover:underline">
              View all {stats.totalAudits}
            </Link>
          )}
        </div>
        <RecentAudits audits={recent} pro={account.pro} />
      </section>

      {!account.pro && (
        <section className="flex flex-col items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-14 text-muted">
            Sending reports to clients? Pro puts your logo and colors on them and adds PDF export.
          </p>
          <Link
            href="/billing"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-sm border border-line bg-paper px-4 text-14 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-wash"
          >
            See Pro
          </Link>
        </section>
      )}
    </>
  );
}

function Stat({
  label,
  value,
  note,
  alert = false,
}: {
  label: string;
  value: number | null;
  note: string;
  alert?: boolean;
}) {
  return (
    <div className="flex min-w-[160px] shrink-0 flex-col gap-1 rounded-sm border border-line p-4 lg:p-5">
      <dt className="text-14 text-muted">{label}</dt>
      <dd
        className={`font-mono text-28 font-semibold tabular-nums ${
          value === null ? "text-muted" : alert ? "text-bad" : "text-ink"
        }`}
      >
        {value ?? "-"}
        {value === null && <span className="sr-only">No finished audits yet</span>}
      </dd>
      <dd className="text-14 text-muted">{note}</dd>
    </div>
  );
}

// Same outline as the loaded page, so nothing jumps when it streams in.
function DashboardSkeleton() {
  const block = "rounded-sm border border-line bg-wash";
  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="flex flex-col gap-6 lg:gap-8">
      <div className={`${block} h-[124px] sm:h-[108px]`} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${block} h-[116px] ${i > 0 ? "hidden sm:block" : ""}`} />
        ))}
      </div>
      <div className={`${block} h-[300px]`} />
    </div>
  );
}
