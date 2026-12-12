import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AuditFiltersForm } from "@/components/app/AuditFiltersForm";
import { RecentAudits } from "@/components/app/RecentAudits";
import { auditsHref, parseAuditFilters } from "@/lib/audit-filters";
import { AUDITS_PAGE_SIZE, getAccount, getAuditPage } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "Audits: WebAuth",
  robots: { index: false },
};

// Every audit the user has run, 20 a page: search by domain, filter by date
// and score, sort. State lives in the URL (?q=&range=&score=&sort=&page=),
// so it works without JS and can be bookmarked (lib/audit-filters.ts).
export default function AuditsPage({ searchParams }: PageProps<"/audits">) {
  return (
    <main className="flex w-full max-w-[1120px] flex-1 flex-col gap-6 px-5 py-6 lg:gap-8 lg:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-28 font-bold tracking-[-0.01em] text-ink">Audits</h1>
        <p className="text-16 text-muted">Every site you&apos;ve audited, newest first.</p>
      </div>

      <Suspense fallback={<div aria-busy="true" className="h-[480px] rounded-sm border border-line bg-wash" />}>
        <Audits searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Audits({ searchParams }: Pick<PageProps<"/audits">, "searchParams">) {
  const [account, params] = await Promise.all([getAccount(), searchParams]);
  const filters = parseAuditFilters(params);
  const { page } = filters;

  const { audits, total } = await getAuditPage(account.id, filters);
  const pages = Math.max(1, Math.ceil(total / AUDITS_PAGE_SIZE));
  const first = total === 0 ? 0 : (page - 1) * AUDITS_PAGE_SIZE + 1;
  const last = Math.min(page * AUDITS_PAGE_SIZE, total);
  const filtered = Boolean(filters.query || filters.range || filters.score);
  const href = (p: number) => auditsHref({ ...filters, page: p });

  return (
    <section aria-label="All audits" className="flex flex-col gap-4">
      <AuditFiltersForm filters={filters} />

      {total > 0 && (
        <p className="text-14 text-muted tabular-nums" aria-live="polite">
          {first}-{last} of {total} {filtered ? "matching" : ""} {total === 1 ? "audit" : "audits"}
        </p>
      )}

      <RecentAudits
        audits={audits}
        pro={account.pro}
        empty={
          filtered
            ? { title: "No matches", text: "No audits match these filters. Try a wider date range or clear them." }
            : page > 1
              ? { title: "Nothing on this page", text: "Go back to the first page." }
              : { title: "No audits yet", text: "Run your first one from the dashboard." }
        }
      />

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-4">
          <PageLink href={href(page - 1)} disabled={page <= 1} rel="prev">
            <ChevronLeft className="size-4" strokeWidth={2} aria-hidden="true" />
            Previous
          </PageLink>
          <span className="text-14 text-muted tabular-nums">
            Page {Math.min(page, pages)} of {pages}
          </span>
          <PageLink href={href(page + 1)} disabled={page >= pages} rel="next">
            Next
            <ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" />
          </PageLink>
        </nav>
      )}
    </section>
  );
}

function PageLink({
  href,
  disabled,
  rel,
  children,
}: {
  href: string;
  disabled: boolean;
  rel: "prev" | "next";
  children: ReactNode;
}) {
  const cls = "inline-flex h-10 items-center gap-1 rounded-sm border border-line px-3 text-14 font-semibold";
  if (disabled)
    return (
      <span aria-disabled="true" className={`${cls} cursor-not-allowed bg-wash text-muted`}>
        {children}
      </span>
    );
  return (
    <Link href={href} rel={rel} className={`${cls} bg-paper text-ink transition-colors duration-150 ease-out hover:bg-wash`}>
      {children}
    </Link>
  );
}
