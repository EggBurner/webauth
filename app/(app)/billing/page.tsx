import type { Metadata } from "next";
import { Suspense } from "react";
import { and, desc, eq } from "drizzle-orm";
import { firstParam } from "@/components/AuthShell";
import { CheckoutButton, PortalButton, outlineButton } from "@/components/app/BillingButtons";
import { CheckoutNotice } from "@/components/app/CheckoutNotice";
import { getCustomerId } from "@/lib/billing";
import { getAccount } from "@/lib/dashboard";
import { db } from "@/lib/db";
import { creditLedger, subscriptions } from "@/lib/db/schema";
import { PACKS, PRO, formatPrice, perAudit } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Billing: WebAuth",
  robots: { index: false },
};

const card = "flex flex-col gap-4 rounded-sm border border-line p-4 sm:p-6";

const date = (d: Date) =>
  d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export default async function BillingPage({ searchParams }: PageProps<"/billing">) {
  return (
    <main className="flex w-full max-w-[1120px] flex-1 flex-col gap-6 px-5 py-6 lg:gap-8 lg:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-28 font-bold tracking-[-0.01em] text-ink">Billing</h1>
        <p className="text-16 text-muted">Buy audits, or manage your Pro plan. Payments go through Stripe.</p>
      </div>

      <Suspense fallback={<div aria-busy="true" className="h-[320px] rounded-sm border border-line bg-wash" />}>
        <Billing searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Billing({ searchParams }: Pick<PageProps<"/billing">, "searchParams">) {
  const account = await getAccount();
  const [params, customerId, [sub], purchases] = await Promise.all([
    searchParams,
    getCustomerId(account.id),
    db
      .select({ status: subscriptions.status, currentPeriodEnd: subscriptions.currentPeriodEnd })
      .from(subscriptions)
      .where(eq(subscriptions.userId, account.id))
      .orderBy(desc(subscriptions.currentPeriodEnd))
      .limit(1),
    db
      .select({ id: creditLedger.id, delta: creditLedger.delta, createdAt: creditLedger.createdAt })
      .from(creditLedger)
      .where(and(eq(creditLedger.userId, account.id), eq(creditLedger.reason, "purchase")))
      .orderBy(desc(creditLedger.createdAt))
      .limit(10),
  ]);

  return (
    <>
      <CheckoutNotice status={firstParam(params.checkout)} plan={firstParam(params.plan)} />

      {account.pro && sub ? (
        <section aria-labelledby="plan" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="plan" className="flex items-center gap-2 text-20 font-bold text-ink">
              <span className="rounded-sm bg-accent px-2 py-0.5 text-16 font-semibold text-accent-ink">Pro</span>
              {formatPrice(PRO.priceCents)} a month
            </h2>
            <span className="text-14 text-muted tabular-nums">
              {account.auditsThisMonth} of {PRO.fairUseCap} audits this month
            </span>
          </div>
          {sub.status === "past_due" ? (
            <p className="text-16 font-semibold text-bad">
              Your last payment failed. Update your card to keep Pro; Stripe will try again.
            </p>
          ) : (
            <p className="text-16 text-muted">Current period ends on {date(sub.currentPeriodEnd)}.</p>
          )}
          <div className="self-start">
            <PortalButton>Manage subscription</PortalButton>
          </div>
        </section>
      ) : (
        <>
          <section aria-labelledby="balance" className={card}>
            <div className="flex flex-col gap-1">
              <h2 id="balance" className="text-20 font-bold text-ink">
                Audit balance
              </h2>
              <p
                className={`font-mono text-44 font-semibold tabular-nums ${account.balance > 0 ? "text-ink" : "text-bad"}`}
              >
                {account.balance}
              </p>
              <p className="text-14 text-muted">Each audit uses 1. Credits never expire.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {PACKS.map((pack) => (
                <div key={pack.id} className="flex flex-col gap-3 rounded-sm border border-line bg-wash p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-16 font-semibold text-ink">{pack.audits} audits</span>
                    <span className="font-mono text-20 font-semibold tabular-nums">{formatPrice(pack.priceCents)}</span>
                  </div>
                  <span className="text-14 text-muted">{perAudit(pack)} per audit, one-time</span>
                  <CheckoutButton plan={pack.id} className={`${outlineButton} w-full`}>
                    Buy {pack.audits} audits
                  </CheckoutButton>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="pro" className={card}>
            <div className="flex flex-col gap-1">
              <h2 id="pro" className="text-20 font-bold text-ink">
                Pro, {formatPrice(PRO.priceCents)} a month
              </h2>
              <p className="text-16 text-muted">
                Up to {PRO.fairUseCap} audits a month, white-label reports and PDF export. Cancel any time.
              </p>
              {sub?.status === "canceled" && (
                <p className="text-14 text-muted">Your last Pro plan ended on {date(sub.currentPeriodEnd)}.</p>
              )}
            </div>
            <div className="self-start">
              <CheckoutButton plan={PRO.id}>Upgrade to Pro</CheckoutButton>
            </div>
          </section>
        </>
      )}

      {customerId && (
        <section aria-labelledby="history" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="history" className="text-20 font-bold text-ink">
              Purchases
            </h2>
            {!account.pro && (
              <PortalButton className="inline-flex items-center gap-1.5 rounded-sm text-14 font-semibold text-accent-deep hover:underline disabled:cursor-not-allowed disabled:opacity-70">
                View receipts
              </PortalButton>
            )}
          </div>
          {purchases.length === 0 ? (
            <p className="text-14 text-muted">No credit packs bought yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {purchases.map((p) => (
                <li key={p.id} className="flex justify-between gap-4 py-2 text-14">
                  <span className="text-ink">{p.delta} audits</span>
                  <span className="text-muted">{date(p.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
