import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Accessibility, Gauge, Search, ShieldCheck, type LucideIcon } from "lucide-react";
import { SessionSiteHeader } from "@/components/SessionSiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CATEGORIES } from "@/lib/audit/types";
import { LEGAL } from "@/lib/legal";
import { FREE_AUDITS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "About: WebAuth",
  description:
    "WebAuth turns a website audit into a short, scored report a client can read in thirty seconds. Who builds it and how it works.",
};

const container = "mx-auto max-w-[1120px] px-5 md:px-6";
const h2 = "text-28 font-bold tracking-[-0.01em] text-ink";
const link = "font-semibold text-accent-deep hover:underline";

// Matches the checks in pkg/checks and the weights in lib/audit/types.ts.
const CHECKS: Record<string, { icon: LucideIcon; body: string }> = {
  performance: {
    icon: Gauge,
    body: "Mobile load speed from Google PageSpeed Insights: Largest Contentful Paint, blocking time, layout shift and more.",
  },
  seo: {
    icon: Search,
    body: "The basics search engines read: title, description, headings, canonical, robots rules and sitemap, plus broken links that send visitors to dead ends.",
  },
  accessibility: {
    icon: Accessibility,
    body: "Problems that shut people out, like images without alt text, a missing page language or a missing mobile viewport, from Lighthouse's accessibility audit.",
  },
  security: {
    icon: ShieldCheck,
    body: "HTTPS, redirects and the security headers browsers rely on, such as Strict-Transport-Security and Content-Security-Policy.",
  },
};

const PRINCIPLES = [
  {
    title: "Plain English first",
    body: "Every finding says what is wrong and how to fix it, in words a business owner understands. The technical detail is there for whoever does the work.",
  },
  {
    title: "Ranked by impact",
    body: "Fixes are ordered by how much they cost the score, so the first thing on the list is the first thing worth doing.",
  },
  {
    title: "Honest scores",
    body: "If a check can't run, its category is left out of the score instead of being guessed, and the report says so. Failed audits are refunded automatically.",
  },
  {
    title: "Light on your data",
    body: "No ads, no analytics trackers, no selling data. Reports are unlisted and kept out of search engines.",
  },
];

export default function AboutPage() {
  return (
    <>
      <Suspense fallback={<SiteHeader />}>
        <SessionSiteHeader />
      </Suspense>
      <main className="flex-1">
        <section className={`${container} flex flex-col gap-5 py-10 md:py-16`}>
          <p className="text-14 font-semibold text-accent-deep">About {LEGAL.product}</p>
          <h1 className="max-w-[20ch] text-28 font-bold tracking-[-0.01em] text-balance text-ink md:text-44 md:tracking-[-0.02em]">
            Website audits your clients will actually read
          </h1>
          <p className="max-w-[62ch] text-16 text-muted">
            Most audit tools hand you a hundred warnings and leave you to work out which matter. {LEGAL.product} runs
            the checks that count, scores the site out of 100 and ranks the fixes, so a freelancer or agency can send a
            prospect a link that makes the case in thirty seconds.
          </p>
        </section>

        <section aria-labelledby="checks-title" className="border-y border-line bg-wash">
          <div className={`${container} flex flex-col gap-6 py-10 md:py-14`}>
            <div className="flex flex-col gap-2">
              <h2 id="checks-title" className={h2}>
                What every audit checks
              </h2>
              <p className="max-w-[62ch] text-16 text-muted">
                Four areas, weighted by how much they matter to a typical business site. An audit takes under a minute.
              </p>
            </div>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CATEGORIES.map((c) => {
                const { icon: Icon, body } = CHECKS[c.key];
                return (
                  <li key={c.key} className="flex flex-col gap-2 rounded-sm border border-line bg-paper p-4 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="inline-flex items-center gap-2 text-20 font-bold text-ink">
                        <Icon className="size-5 text-accent-deep" strokeWidth={2} aria-hidden="true" />
                        {c.name}
                      </h3>
                      <span className="font-mono text-14 text-muted">{c.weight}% of score</span>
                    </div>
                    <p className="text-16 text-muted">{body}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section aria-labelledby="principles-title" className={`${container} flex flex-col gap-6 py-10 md:py-14`}>
          <h2 id="principles-title" className={h2}>
            How we build it
          </h2>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="flex flex-col gap-1 border-t border-line pt-4">
                <dt className="text-16 font-semibold text-ink">{p.title}</dt>
                <dd className="text-16 text-muted">{p.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="who-title" className={`${container} pb-10 md:pb-16`}>
          <div className="flex flex-col gap-4 rounded-sm border border-line p-4 sm:p-6 md:flex-row md:items-end md:justify-between">
            <div className="flex max-w-[62ch] flex-col gap-2">
              <h2 id="who-title" className="text-20 font-bold text-ink">
                Who&apos;s behind it
              </h2>
              <p className="text-16 text-muted">
                {LEGAL.product} is built and run by {LEGAL.operator}, an independent developer in Lahore, Pakistan.
                Questions, ideas or a check you&apos;d like to see?{" "}
                <Link href="/contact" className={link}>
                  Get in touch
                </Link>
                .
              </p>
            </div>
            <Link
              href="/signup"
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-sm bg-accent px-5 text-16 font-semibold text-accent-ink transition-colors duration-150 ease-out hover:bg-accent-deep hover:text-accent-deep-ink"
            >
              Try {FREE_AUDITS} free audits
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter className="pb-6 md:pb-0" />
    </>
  );
}
