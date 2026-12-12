import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Check, ChevronDown, Minus, Plus } from "lucide-react";
import { PackPicker } from "@/components/PackPicker";
import { SiteFooter } from "@/components/SiteFooter";
import { SessionSiteHeader } from "@/components/SessionSiteHeader";
import { SiteHeader } from "@/components/SiteHeader";
import {
  FREE_AUDITS,
  PACKS,
  PRO,
  formatPrice,
  proBreakEven,
} from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Pricing: WebAuth",
  description: `Start with ${FREE_AUDITS} free audits. Buy credit packs from ${formatPrice(PACKS[0].priceCents)}, or go Pro for ${formatPrice(PRO.priceCents)} a month for unlimited white-label reports.`,
};

const container = "mx-auto max-w-[1200px] px-5 md:px-6";
const sectionTitle = "text-28 font-semibold tracking-[-0.01em] text-balance";
const card = "rounded-sm border border-line bg-paper";
const secondaryButton =
  "inline-flex min-h-12 w-full items-center justify-center rounded-sm border border-ink text-16 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-ink hover:text-paper";

const packSizes = PACKS.map((p) => p.audits).join(" or ");

const freeFeatures = [
  `${FREE_AUDITS} audits on signup`,
  "Full scored report",
  "Ranked list of fixes",
  "Shareable report link",
  "No credit card",
];

const bundleFeatures = [
  "Credits never expire",
  "Full scored report",
  "Ranked list of fixes",
  "Shareable report link",
  "Failed audits refunded automatically",
];

const proFeatures = [
  "Unlimited audits",
  "Everything in Bundle",
  "White-label reports with your logo and color",
  "Hide WebAuth branding",
  "PDF export",
];

type Cell = string | boolean;

const compareGroups: { title: string; rows: [string, Cell, Cell, Cell][] }[] = [
  {
    title: "Audits",
    rows: [
      [
        "Audits included",
        `${FREE_AUDITS} on signup`,
        `${packSizes}, one-time`,
        "Unlimited",
      ],
      ["Credits expire", "Never", "Never", "n/a"],
    ],
  },
  {
    title: "Report",
    rows: [
      ["Performance, SEO, accessibility, security, broken links", true, true, true],
      ["Ranked list of fixes", true, true, true],
      ["Shareable report link", true, true, true],
    ],
  },
  {
    title: "Branding and export",
    rows: [
      ["PDF export", false, false, true],
      ["White-label logo and color", false, false, true],
      ["Hide WebAuth branding", false, false, true],
    ],
  },
];

const faqs = [
  {
    q: "What counts as one audit?",
    a: "One URL scanned once, with all checks run and a full report generated.",
  },
  {
    q: "What happens if an audit fails?",
    a: "If a site is unreachable or the scan errors, your credit is refunded automatically. On Pro, failed audits don't count toward your usage.",
  },
  {
    q: "Is Pro really unlimited?",
    a: `Yes, within fair use of ${PRO.fairUseCap} audits a month. That covers even busy agencies; if you need more, get in touch.`,
  },
  {
    q: "Do credits expire?",
    a: "No. Credits stay on your account until you use them.",
  },
  {
    q: "Can I cancel Pro anytime?",
    a: "Yes. You keep Pro until the end of the billing period. Manage or cancel it from the billing portal.",
  },
  {
    q: "Which payment methods do you accept?",
    a: "Major credit and debit cards, processed by Stripe.",
  },
];

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-3 text-16">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <Check
            className="mt-1 size-4 shrink-0 text-good"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function CompareCell({ value, pro }: { value: Cell; pro?: boolean }) {
  if (value === true)
    return <Check className="mx-auto size-4" strokeWidth={2} aria-label="Included" />;
  if (value === false)
    return (
      <Minus
        className="mx-auto size-4 text-muted"
        strokeWidth={2}
        aria-label="Not included"
      />
    );
  return <span className={pro ? "font-semibold" : "text-muted"}>{value}</span>;
}

export default function PricingPage() {
  return (
    <>
      <Suspense fallback={<SiteHeader />}>
        <SessionSiteHeader />
      </Suspense>

      <main className="flex-1">
        {/* 1. Header */}
        <section
          aria-labelledby="pricing-title"
          className="pt-10 pb-8 md:pt-20 md:pb-12"
        >
          <div className={`${container} flex flex-col gap-4`}>
            <p className="text-14 font-semibold text-accent-deep">Pricing</p>
            <h1
              id="pricing-title"
              className="max-w-[18ch] text-[34px] leading-[1.1] font-bold tracking-[-0.03em] text-balance md:text-44"
            >
              Pay per audit, or go unlimited.
            </h1>
            <p className="max-w-[58ch] text-16 text-muted text-pretty md:text-20">
              Every plan includes the full scored report. Credits never expire,
              and a failed audit is refunded automatically.
            </p>
          </div>
        </section>

        {/* 2. Plans. Stacked Pro first on phones; Pro sits 24px taller on desktop. */}
        <section aria-label="Plans" className="pb-16 md:pb-24">
          <div
            className={`${container} grid grid-cols-1 gap-6 pt-4 lg:grid-cols-3 lg:pt-6`}
          >
            {/* Free */}
            <div className={`${card} order-3 flex flex-col gap-6 p-6 md:p-8 lg:order-1`}>
              <div className="flex flex-col gap-3">
                <h2 className="text-20 font-semibold">Free</h2>
                <p className="font-mono text-44 font-semibold tabular-nums">$0</p>
                <p className="text-16 text-muted">Try it on your own site.</p>
              </div>
              <Link href="/signin" className={secondaryButton}>
                Start free
              </Link>
              <hr className="border-line" />
              <FeatureList items={freeFeatures} />
            </div>

            {/* Bundle */}
            <div className={`${card} order-2 flex flex-col gap-6 p-6 md:p-8`}>
              <h2 className="text-20 font-semibold">Bundle</h2>
              <PackPicker />
              <hr className="border-line" />
              <FeatureList items={bundleFeatures} />
            </div>

            {/* Pro */}
            <div className="relative order-1 flex flex-col gap-6 rounded-sm border-2 border-accent bg-paper p-6 pt-10 md:p-8 md:pt-10 lg:order-3 lg:-mt-6">
              <p className="absolute -top-3.5 left-6 rounded-sm bg-accent px-3 py-0.5 text-14 font-semibold text-accent-ink md:left-8">
                Best for agencies
              </p>
              <div className="flex flex-col gap-3">
                <h2 className="text-20 font-semibold">Pro</h2>
                <div className="flex flex-col gap-1">
                  <p className="flex items-baseline gap-2">
                    <span className="font-mono text-44 font-semibold tabular-nums">
                      {formatPrice(PRO.priceCents)}
                    </span>
                    <span className="text-16 text-muted">/ month</span>
                  </p>
                  <p className="text-14 text-muted">Cancel anytime.</p>
                </div>
                <p className="text-16 text-muted">
                  For agencies and freelancers who audit clients every week.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Link
                  href="/billing"
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-accent text-16 font-semibold text-accent-ink transition-colors duration-150 ease-out hover:bg-accent-deep hover:text-accent-deep-ink"
                >
                  Go Pro
                </Link>
                <p className="text-center text-14 text-muted">
                  Cheaper than credits from {proBreakEven()} audits a month.
                </p>
              </div>
              <hr className="border-line" />
              <FeatureList items={proFeatures} />
            </div>
          </div>
        </section>

        {/* 3. Compare plans (desktop and tablet only, as in the mobile design) */}
        <section
          aria-labelledby="compare-title"
          className="hidden pb-16 md:block md:pb-24"
        >
          <div className={container}>
            <h2 id="compare-title" className={`${sectionTitle} mb-6`}>
              Compare plans
            </h2>
            <div className={`${card} overflow-hidden`}>
              <table className="w-full border-collapse text-left text-16">
                <thead className="border-b border-line bg-wash">
                  <tr>
                    <th scope="col" className="w-[46%] py-4 pr-4 pl-6 text-14 font-semibold text-muted">
                      Feature
                    </th>
                    <th scope="col" className="w-[18%] px-4 py-4 text-center font-semibold">
                      Free
                    </th>
                    <th scope="col" className="w-[18%] px-4 py-4 text-center font-semibold">
                      Bundle
                    </th>
                    <th scope="col" className="w-[18%] border-x-2 border-t-2 border-accent bg-paper px-4 py-4 text-center font-semibold">
                      Pro
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {compareGroups.map((group, gi) => (
                    <GroupRows
                      key={group.title}
                      group={group}
                      last={gi === compareGroups.length - 1}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 4. FAQ */}
        <section aria-labelledby="faq-title" className="pb-16 md:pb-24">
          <div className={`${container} grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8`}>
            <h2 id="faq-title" className={`${sectionTitle} lg:col-span-4`}>
              Pricing questions
            </h2>
            <div className="flex flex-col gap-3 lg:col-span-8">
              {faqs.map((f, i) => (
                <details key={f.q} open={i === 0} className={`${card} group`}>
                  <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-sm px-4 text-16 font-semibold md:px-6">
                    {f.q}
                    <span className="shrink-0 text-muted md:hidden" aria-hidden="true">
                      <Plus className="size-5 group-open:hidden" />
                      <Minus className="hidden size-5 group-open:block" />
                    </span>
                    <ChevronDown
                      className="hidden size-5 shrink-0 text-muted transition-transform duration-[180ms] ease-out group-open:rotate-180 md:block"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="px-4 pb-4 text-14 text-muted md:px-6 md:pb-6 md:text-16">
                    {f.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Closing strip */}
        <section className="border-t border-line bg-wash">
          <div
            className={`${container} flex min-h-[120px] flex-col items-start justify-between gap-4 py-6 sm:flex-row sm:items-center`}
          >
            <p className="text-20 font-semibold">
              Not sure yet? Run an audit on your own site first.
            </p>
            <Link
              href="/signin"
              className="inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-sm border border-ink px-6 text-16 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-ink hover:text-paper sm:w-auto"
            >
              Audit a site free
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter className="pb-6 md:pb-0" />
    </>
  );
}

function GroupRows({
  group,
  last,
}: {
  group: (typeof compareGroups)[number];
  last: boolean;
}) {
  return (
    <>
      <tr className="bg-wash">
        <th
          colSpan={3}
          scope="colgroup"
          className="py-2.5 pr-4 pl-6 text-14 font-semibold tracking-wider text-muted uppercase"
        >
          {group.title}
        </th>
        <td className="border-x-2 border-accent bg-wash" />
      </tr>
      {group.rows.map(([label, free, bundle, pro], ri) => (
        <tr key={label} className="h-14">
          <th scope="row" className="pr-4 pl-6 font-normal">
            {label}
          </th>
          <td className="px-4 text-center">
            <CompareCell value={free} />
          </td>
          <td className="px-4 text-center">
            <CompareCell value={bundle} />
          </td>
          <td
            className={`border-x-2 border-accent px-4 text-center ${
              last && ri === group.rows.length - 1 ? "border-b-2" : ""
            }`}
          >
            <CompareCell value={pro} pro />
          </td>
        </tr>
      ))}
    </>
  );
}
