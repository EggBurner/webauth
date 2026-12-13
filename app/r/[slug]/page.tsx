import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { Report } from "@/components/report/Report";
import { getPublicReport } from "@/lib/audit/queries";

// Public report: anyone with the link can open it, no account needed.
// Kept out of search engines (architecture doc, section 7).
//
// White-label (Pro) reports show the agency's logo instead of the WebAuth
// header, with a small "Made with WebAuth" line unless the agency hid it.
export const metadata: Metadata = {
  title: "Website audit report",
  robots: { index: false, follow: false },
};

export default function PublicReportPage({ params }: PageProps<"/r/[slug]">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-5 py-6 lg:p-8">
          <div aria-busy="true" className="h-[480px] rounded-sm border border-line bg-wash" />
        </main>
      }
    >
      <PublicReport params={params} />
    </Suspense>
  );
}

async function PublicReport({ params }: Pick<PageProps<"/r/[slug]">, "params">) {
  const { slug } = await params;
  const report = await getPublicReport(slug);
  if (!report) notFound();
  const brand = report.branding;
  const branded = Boolean(brand?.logoUrl || brand?.companyName);

  return (
    <>
      {!branded && (
        <header className="border-b border-line">
          <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-5 lg:px-8">
            <Link href="/" aria-label="WebAuth home" className="rounded-sm">
              <Logo height={22} priority />
            </Link>
            <Link href="/" className="rounded-sm text-14 font-semibold text-accent-deep hover:underline">
              Audit your own site
            </Link>
          </div>
        </header>
      )}
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-5 py-6 lg:p-8">
        <Report report={report} />
      </main>
      {branded && !brand?.hideWebauth && (
        <footer className="mx-auto w-full max-w-[1120px] px-5 pb-6 text-14 text-muted lg:px-8">
          Made with{" "}
          <Link href="/" className="rounded-sm font-semibold text-ink hover:underline">
            WebAuth
          </Link>
        </footer>
      )}
    </>
  );
}
