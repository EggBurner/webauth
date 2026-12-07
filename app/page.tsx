import Link from "next/link";
import type { ReactNode } from "react";
import { HeroReport } from "@/components/HeroReport";
import { Logo } from "@/components/Logo";
import { UrlInput } from "@/components/UrlInput";
import { bandOf, type Category } from "@/lib/score";

/* ------------------------------------------------------------------ */
/* Sample data. TODO: replace with a real audit of a public site       */
/* (design.md 5.1 #2) and link to its live /r/[slug] report.          */
/* ------------------------------------------------------------------ */

const SAMPLE_DOMAIN = "webaudit.abebuilds.dev";
const SAMPLE_DATE = "7 Dec 2026";

const categories: Category[] = [
  { name: "Speed", weight: 35, score: 64 },
  { name: "SEO", weight: 25, score: 81 },
  { name: "Accessibility", weight: 20, score: 70 },
  { name: "Security", weight: 20, score: 78 },
];


type Severity = "Critical" | "Should fix" | "Minor";

const fixes: {
  title: string;
  why: string;
  severity: Severity;
  category: string;
  fix: string;
  affected: string[];
}[] = [
  {
    title: "Images are much larger than they need to be",
    why: "Adds about 3s to load time on phones. Slow pages lose visitors before they see your offer.",
    severity: "Critical",
    category: "Speed",
    fix: "Resize images to the size they are shown at and serve them as WebP or AVIF. The two largest:",
    affected: ["/assets/hero-team.jpg  2.4 MB", "/assets/office.png  1.1 MB"],
  },
  {
    title: "Six pages have no description for search results",
    why: "Google writes its own snippet for these pages, which usually makes people less likely to click.",
    severity: "Should fix",
    category: "SEO",
    fix: "Add a unique <meta name=\"description\"> of about 150 characters to each page:",
    affected: ["/about", "/services", "/services/web", "/contact", "/blog", "/blog/2026-update"],
  },
  {
    title: "Grey text on the contact page is too faint to read",
    why: "Visitors with weaker eyesight, or anyone on a phone in sunlight, will struggle to read your phone number.",
    severity: "Should fix",
    category: "Accessibility",
    fix: "The text color has a contrast ratio of 2.8:1 against its background. Darken it to reach at least 4.5:1:",
    affected: [".contact-details p  #9a9a9a on #ffffff → #767676"],
  },
];

const checks = [
  {
    name: "Speed",
    weight: 35,
    looks: "Mobile load time, image sizes, scripts that hold up the page, layout that jumps while loading",
    example: "Your homepage takes 6.2s to load on phones.",
  },
  {
    name: "SEO",
    weight: 25,
    looks: "Page titles, search descriptions, canonical tags, sitemap, broken links",
    example: "23 links on your site lead to pages that no longer exist.",
  },
  {
    name: "Accessibility",
    weight: 20,
    looks: "Text contrast, form labels, image descriptions, keyboard navigation",
    example: "The newsletter form has no labels, so screen readers announce it as blank.",
  },
  {
    name: "Security",
    weight: 20,
    looks: "HTTPS, certificate expiry, security headers",
    example: "Your SSL certificate expires in 9 days.",
  },
];

const steps = [
  {
    title: "Paste a URL",
    body: "Any public page. There is no script to install and you don't need access to the site, so it works on prospects too.",
  },
  {
    title: "Watch the checks come in",
    body: "Speed, SEO, accessibility and security run at the same time. The report fills in section by section, usually in under a minute.",
  },
  {
    title: "Send the link",
    body: "Every report gets its own page your client can open without an account. Pro adds a PDF with your logo and colors.",
  },
];

const footerColumns = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/#how" },
      { label: "Example report", href: "/#example" },
      { label: "What it checks", href: "/#checks" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

/* ------------------------------------------------------------------ */

const severityColor: Record<Severity, string> = {
  Critical: "text-bad",
  "Should fix": "text-warn",
  Minor: "text-muted",
};

const navLinkBase =
  "min-h-11 items-center rounded-sm text-14 text-muted transition-colors duration-150 ease-out-soft hover:text-ink";
const navLinkClass = `inline-flex ${navLinkBase}`;
const navLinkWide = `hidden md:inline-flex ${navLinkBase}`;

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 transition-transform duration-[180ms] ease-out-soft group-open:rotate-180"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */

export default function Home() {
  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-6 px-4 sm:px-6">
          <Link href="/" className="rounded-sm" aria-label="WebAuth home">
            <Logo className="text-20" />
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-6">
            <a href="#how" className={navLinkWide}>
              How it works
            </a>
            <a href="#example" className={navLinkWide}>
              Example report
            </a>
            <a href="#checks" className={navLinkWide}>
              What it checks
            </a>
            <Link href="/pricing" className={navLinkClass}>
              Pricing
            </Link>
            <Link
              href="/signin"
              className={`${navLinkClass} font-semibold text-ink hover:text-accent-deep`}
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. Hero: asymmetric split, input first on mobile */}
        <section
          aria-labelledby="hero-title"
          className="mx-auto grid max-w-[1120px] grid-cols-1 gap-16 px-4 pt-12 pb-24 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:pt-24"
        >
          <div className="flex flex-col items-start gap-6 lg:col-span-5">
            <h1
              id="hero-title"
              className="text-28 font-semibold tracking-[-0.02em] text-balance sm:text-44"
            >
              Audit any website in 60 seconds. Know exactly what to fix.
            </h1>
            <p className="max-w-[52ch] text-16 text-muted">
              Paste a URL and get a scored report on speed, SEO,
              accessibility, broken links and security, with the fixes ranked
              by impact and a link you can send straight to your client.
            </p>
            <div className="w-full">
              <UrlInput id="hero-url" />
              <p className="mt-4 text-14 text-muted">2 free audits, no card.</p>
            </div>
          </div>

          {/* The top of a report: animated score ring, adjustable bars */}
          <div className="lg:col-span-7 lg:pt-4">
            <HeroReport
              domain={SAMPLE_DOMAIN}
              date={SAMPLE_DATE}
              initial={categories}
            />
          </div>
        </section>

        {/* 2. How it works: numbered columns divided by rules */}
        <section
          id="how"
          aria-labelledby="how-title"
          className="scroll-mt-16 border-y border-line bg-wash"
        >
          <div className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6">
          <h2 id="how-title" className="text-28 font-semibold">
            How it works
          </h2>
          <ol className="mt-8 grid grid-cols-1 border-t border-line md:grid-cols-3">
            {steps.map((s, i) => (
              <li
                key={s.title}
                className="border-b border-line py-8 md:border-b-0 md:border-l md:px-6 md:first:border-l-0 md:first:pl-0"
              >
                <span className="font-mono text-44 font-semibold tracking-[-0.03em] text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 text-20 font-semibold">{s.title}</h3>
                <p className="mt-2 text-16 text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
          </div>
        </section>

        {/* 3. Example report: reading size, margin notes */}
        <section
          id="example"
          aria-labelledby="example-title"
          className="scroll-mt-16 py-24"
        >
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
            <div className="max-w-[60ch]">
              <h2 id="example-title" className="text-28 font-semibold">
                A report your client will actually read
              </h2>
              <p className="mt-4 text-16 text-muted">
                It reads like a surveyor&rsquo;s inspection: numbered fixes, a
                severity for each, and what to do about it. The business owner
                reads the top. The developer opens &ldquo;How to fix&rdquo;.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[720px_1fr] lg:gap-12">
              <article
                aria-label={`Example report for ${SAMPLE_DOMAIN}`}
                className="rounded-sm border border-line bg-paper"
              >
                <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-4 py-4 sm:px-8">
                  <Logo className="text-16" />
                  <p className="font-mono text-14 text-muted">
                    {SAMPLE_DOMAIN} · {SAMPLE_DATE}
                  </p>
                </header>

                <div className="px-4 py-8 sm:px-8">
                  <h3 className="text-20 font-semibold">Top fixes</h3>
                  <ol className="mt-4">
                    {fixes.map((f, i) => (
                      <li
                        key={f.title}
                        className="grid grid-cols-[2.5rem_1fr] gap-x-2 border-t border-line py-6 sm:grid-cols-[3rem_1fr]"
                      >
                        <span className="font-mono text-20 font-semibold text-muted">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <h4 className="text-20 font-semibold">{f.title}</h4>
                          <p className="mt-2 max-w-[60ch] text-16">{f.why}</p>
                          <p className="mt-3 text-14">
                            <span
                              className={`font-semibold ${severityColor[f.severity]}`}
                            >
                              {f.severity}
                            </span>
                            <span className="text-muted"> · {f.category}</span>
                          </p>
                          <details className="group mt-3">
                            <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-sm text-14 font-semibold text-accent-deep transition-colors duration-150 ease-out-soft hover:text-ink">
                              How to fix
                              <Chevron />
                            </summary>
                            <div className="mt-2 border-l border-line pl-4 text-14 text-muted">
                              <p>{f.fix}</p>
                              <ul className="mt-2 space-y-1 font-mono text-ink">
                                {f.affected.map((a) => (
                                  <li key={a} className="break-all">
                                    {a}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </details>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <p className="border-t border-line pt-6 text-14 text-muted">
                    2 more fixes, category scores, broken links and technical
                    details follow in the full report.
                  </p>
                </div>

                <footer className="border-t border-line px-4 py-4 text-14 text-muted sm:px-8">
                  Audited with WebAuth · {SAMPLE_DATE}. Scores change as the
                  site changes.
                </footer>
              </article>

              {/* Margin notes, like an inspector's annotations */}
              <aside aria-label="Notes on the report" className="text-14 text-muted">
                <ul className="space-y-6 lg:sticky lg:top-24">
                  <li className="border-l-2 border-ink pl-4">
                    <span className="font-semibold text-ink">01 to 05.</span>{" "}
                    Ranked by severity times how much that category counts, so
                    the costliest problem comes first.
                  </li>
                  <li className="border-l-2 border-line pl-4">
                    <span className="font-semibold text-ink">The sentence under each title</span>{" "}
                    is written for the business owner. No acronyms.
                  </li>
                  <li className="border-l-2 border-line pl-4">
                    <span className="font-semibold text-ink">How to fix</span>{" "}
                    is written for whoever builds the site, with the exact
                    files and pages.
                  </li>
                </ul>
              </aside>
            </div>
          </div>
        </section>

        {/* 4. What it checks: a table, not an icon grid */}
        <section
          id="checks"
          aria-labelledby="checks-title"
          className="scroll-mt-16 border-y border-line bg-wash"
        >
          <div className="mx-auto max-w-[1120px] px-4 py-24 sm:px-6">
          <div className="max-w-[60ch]">
            <h2 id="checks-title" className="text-28 font-semibold">
              What it checks
            </h2>
            <p className="mt-4 text-16 text-muted">
              Four checks run on every audit. Each one gets a score out of 100,
              and the overall score is weighted by how much each area tends to
              cost a site.
            </p>
          </div>

          {/* Table at 768px and up */}
          <table className="mt-12 hidden w-full border-collapse text-left md:table">
            <thead className="bg-paper text-14 text-muted">
              <tr>
                <th scope="col" className="border-y border-line px-4 py-3 font-normal">Check</th>
                <th scope="col" className="border-y border-line px-4 py-3 font-normal">What we look at</th>
                <th scope="col" className="border-y border-line px-4 py-3 font-normal">An example finding</th>
                <th scope="col" className="border-y border-line px-4 py-3 text-right font-normal">Weight</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.name} className="border-b border-line align-top">
                  <th scope="row" className="px-4 py-6 text-20 font-semibold">
                    {c.name}
                  </th>
                  <td className="max-w-[32ch] px-4 py-6 text-16 text-muted">
                    {c.looks}
                  </td>
                  <td className="px-4 py-6 text-16">&ldquo;{c.example}&rdquo;</td>
                  <td className="px-4 py-6 text-right font-mono text-20 font-semibold tabular-nums">
                    {c.weight}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Stacked list below 768px */}
          <dl className="mt-8 border-t border-line md:hidden">
            {checks.map((c) => (
              <div key={c.name} className="border-b border-line py-6">
                <dt className="flex items-baseline justify-between">
                  <span className="text-20 font-semibold">{c.name}</span>
                  <span className="font-mono text-16 font-semibold">
                    {c.weight}%
                  </span>
                </dt>
                <dd className="mt-2 text-14 text-muted">{c.looks}</dd>
                <dd className="mt-3 text-16">&ldquo;{c.example}&rdquo;</dd>
              </div>
            ))}
          </dl>
          </div>
        </section>

        {/* 5. For agencies: before / after */}
        <section
          aria-labelledby="agency-title"
          className="py-24"
        >
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-12">
              <h2 id="agency-title" className="text-28 font-semibold">
                Send it under your own name
              </h2>
              <p className="max-w-[60ch] text-16 text-muted">
                Running a prospect&rsquo;s site through WebAuth and sending the
                report makes a stronger first email than a generic pitch. With
                Pro, the report and PDF carry your logo and colors instead of
                ours, and the WebAuth mark disappears.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
              <BrandedHeader
                label="Default"
                accent="var(--color-accent)"
                brand={<Logo className="text-16" />}
                footer="Audited with WebAuth"
              />
              <BrandedHeader
                label="Pro, with your branding"
                accent="#22406b"
                brand={
                  <span className="inline-flex items-center gap-2 text-16 font-semibold">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-6 items-center justify-center rounded-sm bg-[#22406b] font-mono text-14 text-paper"
                    >
                      A
                    </span>
                    Acme Digital
                  </span>
                }
                footer="Prepared by Acme Digital"
              />
            </div>
          </div>
        </section>

        {/* 6. CTA: full-bleed accent band */}
        <section
          aria-labelledby="cta-title"
          className="on-accent bg-accent py-24 text-accent-ink"
        >
          <div className="mx-auto flex max-w-[720px] flex-col items-center gap-8 px-4 text-center sm:px-6">
            <h2
              id="cta-title"
              className="text-28 font-semibold tracking-[-0.02em] text-balance sm:text-44"
            >
              Find what&rsquo;s wrong with any website in a minute.
            </h2>
            <div className="w-full max-w-[560px] text-left">
              <UrlInput id="cta-url" variant="onAccent" />
              <p className="mt-4 text-center text-14">2 free audits, no card.</p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-x-8 gap-y-12 border-b border-line py-12 md:grid-cols-12">
            <div className="col-span-2 flex flex-col gap-2 md:col-span-5">
              <Link href="/" className="self-start rounded-sm" aria-label="WebAuth home">
                <Logo className="text-20" />
              </Link>
              <p className="max-w-[36ch] text-14 text-muted">
                Website audits and plain-English client reports in under a
                minute.
              </p>
            </div>
            {footerColumns.map((col) => (
              <nav
                key={col.title}
                aria-label={col.title}
                className="flex flex-col md:col-span-2 md:last:col-span-3"
              >
                <h2 className="text-14 font-semibold">{col.title}</h2>
                <ul className="mt-2">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className={navLinkClass}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <p className="py-6 text-14 text-muted">
            © 2026 WebAuth. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  );
}

function BrandedHeader({
  label,
  accent,
  brand,
  footer,
}: {
  label: string;
  accent: string;
  brand: ReactNode;
  footer: string;
}) {
  const b = bandOf(91);
  return (
    <figure>
      <figcaption className="mb-3 text-14 text-muted">{label}</figcaption>
      <div
        className="rounded-sm border border-line border-t-4 bg-paper"
        style={{ borderTopColor: accent }}
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          {brand}
          <span className="font-mono text-14 text-muted">{SAMPLE_DOMAIN}</span>
        </div>
        <div className="flex items-center gap-4 px-6 py-6">
          <span
            className={`font-mono text-44 font-semibold tracking-[-0.03em] tabular-nums ${b.text}`}
          >
            91
          </span>
          <span className="text-14">
            <span className={`font-semibold ${b.text}`}>{b.word}</span>
            <br />
            <span className="text-muted">
              Top fix: 4 links in the footer are broken
            </span>
          </span>
        </div>
        <p className="border-t border-line px-6 py-3 text-14 text-muted">
          {footer}
        </p>
      </div>
    </figure>
  );
}
