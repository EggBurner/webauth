import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { AuditView } from "@/components/report/AuditView";
import { getOwnerReport } from "@/lib/audit/queries";
import { getAccount } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Audit: WebAuth",
  robots: { index: false },
};

// The app layout's nav fallbacks read usePathname(), which a dynamic [id]
// route can't prerender. This page is per-user anyway, so let it block.
export const instant = false;

// The owner's view of one audit: live progress while it runs, then the report.
export default function AuditPage({ params }: PageProps<"/audits/[id]">) {
  return (
    <main className="flex w-full max-w-[1120px] flex-1 flex-col gap-6 px-5 py-6 lg:p-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-14 text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
        Dashboard
      </Link>
      <Suspense fallback={<AuditSkeleton />}>
        <Audit params={params} />
      </Suspense>
    </main>
  );
}

async function Audit({ params }: Pick<PageProps<"/audits/[id]">, "params">) {
  const [account, { id }] = await Promise.all([getAccount(), params]);
  const report = await getOwnerReport(account.id, id);
  if (!report) notFound();
  return <AuditView initial={report} pro={account.pro} />;
}

function AuditSkeleton() {
  const block = "rounded-sm border border-line bg-wash";
  return (
    <div aria-busy="true" aria-label="Loading the audit" className="flex flex-col gap-6">
      <div className={`${block} h-[92px]`} />
      <div className={`${block} h-[240px]`} />
      <div className={`${block} h-[300px]`} />
    </div>
  );
}
