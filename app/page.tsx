import Link from "next/link";
import {
  Accessibility,
  ArrowRight,
  Check,
  ChevronDown,
  EyeOff,
  FileDown,
  Gauge,
  Image as ImageIcon,
  Link2,
  Minus,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Unlink,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ScoreRing } from "@/components/ScoreRing";
import { StickyCta } from "@/components/StickyCta";
import { UrlInput } from "@/components/UrlInput";
import { FREE_AUDITS, PACKS, formatPrice } from "@/lib/pricing";
import { bandOf, weightedScore, type Category } from "@/lib/score";

/* ------------------------------------------------------------------ */
/* Sample data. TODO: replace with a real audit of a public site and   */
/* link to its live /r/[slug] report.                                  */
/* ------------------------------------------------------------------ */

const SAMPLE_DOMAIN = "northstarstudio.co";
const SAMPLE_DATE = "7 Dec 2026";

const categories: Category[] = [
  { name: "Performance", weight: 35, score: 64 },
  { name: "SEO", weight: 25, score: 81 },
  { name: "Accessibility", weight: 20, score: 70 },
  { name: "Security", weight: 20, score: 78 },
];
const overall = weightedScore(categories);

type Severity = "Critical" | "Should fix" | "Minor";

const severityColor: Record<Severity, string> = {
  Critical: "text-bad",
  "Should fix": "text-warn",
  Minor: "text-muted",
};

const topFixes: { title: string; severity: Severity }[] = [
  { title: "Largest image is 2.4 MB, compress it", severity: "Critical" },
  { title: "Missing meta description on 6 pages", severity: "Should fix" },
  { title: "No HSTS header", severity: "Minor" },
];

const checks: { label: string; icon: LucideIcon }[] = [
  { label: "Performance", icon: Gauge },
  { label: "SEO", icon: Search },
  { label: "Accessibility", icon: Accessibility },
  { label: "Security", icon: ShieldCheck },
  { label: "Broken links", icon: Unlink },
];

const steps = [
  {
    title: "Paste a URL",
    body: "Enter any public page or client domain. No script to install and no site access needed, so it works on prospects too.",
  },
  {
    title: "We run 40+ checks at once",
    body: "PageSpeed, SSL, security headers, accessibility and broken links run side by side, usually in under 60 seconds.",
  },
  {
    title: "Share a link or export a PDF",
    body: "Send a clean public link, or download a white-label PDF your client can read in thirty seconds.",
  },
];

const showcasePoints = [
  {
    title: "Ranked fixes first",
    body: "Ordered by severity and category weight, so clients see what costs them traffic straight away.",
    note: "Weighted overall score with a plain-English verdict",
  },
  {
    title: "Plain-English explanations",
    body: "Every finding opens with the business impact. Developer steps sit inside an expandable section.",
    note: "Ranked fixes, business impact first",
  },
  {
    title: "Shareable public link",
    body: "Clients open the report in their browser without creating an account.",
    note: "One-tap public link for clients",
  },
];

const whiteLabel: { label: string; icon: LucideIcon }[] = [
  { label: "Upload your agency logo", icon: Upload },
  { label: "Pick your brand accent color", icon: Palette },
  { label: "Hide all WebAuth branding", icon: EyeOff },
  { label: "Export clean A4 or Letter PDFs", icon: FileDown },
];

const faqs = [
  {
    q: "How long does an audit take?",
    a: "Most audits finish in 20 to 45 seconds. Each section fills in as its checks complete, so you are never staring at a blank spinner.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. WebAuth runs remotely against any public URL, so you can audit a prospect's site before you have server or CMS access.",
  },
  {
    q: "Can I white-label reports for clients?",
    a: "Yes. On Pro you can upload your logo, set your brand accent color, hide WebAuth branding and export PDFs.",
  },
  {
    q: "Do credits expire?",
    a: "No. Credits stay in your balance until you use them, and an audit that fails because a site was unreachable is refunded automatically.",
  },
  {
    q: "Is my data private?",
    a: "Reports are unlisted and kept out of search engines by default. Only people you send the link to can open them.",
  },
];

/* ------------------------------------------------------------------ */

const container = "mx-auto max-w-[1200px] px-5 md:px-6";
const sectionTitle = "text-28 font-semibold tracking-[-0.01em] text-balance";
const card = "rounded-sm border border-line bg-paper";

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        {/* 1. Hero */}
        <section
          id="hero-audit"
          aria-labelledby="hero-title"
          className="overflow-x-clip pt-12 pb-16 md:pb-24"
        >
          <div
            className={`${container} grid grid-cols-1 items-center gap-12 lg:grid-cols-12`}
          >
            <div className="flex flex-col items-start gap-6 lg:col-span-5">
              <h1
                id="hero-title"
                className="text-[34px] leading-[1.1] font-bold tracking-[-0.03em] text-balance sm:text-[56px] sm:leading-[1.06]"
              >
                Audit any website in 60 seconds. Know exactly what to fix.
              </h1>
              <p className="max-w-[52ch] text-16 text-muted text-pretty">
                Paste a URL and get a scored report covering speed, SEO,
                accessibility, broken links and security, with fixes ranked by
                impact.
              </p>
              <div className="w-full">
                <UrlInput id="hero-url" />
                <p className="mt-2 text-center text-14 text-muted sm:text-left">
                  2 free audits. No credit card.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 lg:-mr-12">
              <HeroReportPreview />
            </div>
          </div>
        </section>

        {/* 2. What we check */}
        <section
          aria-label="What we check"
          className="border-y border-line bg-wash py-4"
        >
          <div
            className={`${container} flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-6`}
          >
            <span className="text-14 font-semibold tracking-wider text-muted uppercase">
              What we check
            </span>
            <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:gap-x-12 md:gap-y-2 md:overflow-visible md:px-0 md:pb-0">
              {checks.map(({ label, icon: Icon }) => (
                <li
                  key={label}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-sm border border-line bg-paper px-3.5 text-14 md:min-h-0 md:border-0 md:bg-transparent md:px-0"
                >
                  <Icon className="size-4 text-accent-deep" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 3. How it works */}
        <section
          id="how-it-works"
          aria-labelledby="how-title"
          className="py-16 md:py-24"
        >
          <div className={container}>
            <div className="mb-8 max-w-[60ch] md:mb-12">
              <h2 id="how-title" className={sectionTitle}>
                How it works
              </h2>
              <p className="mt-2 text-16 text-muted">
                No scripts to install, no browser extensions and no 40-tab
                spreadsheets.
              </p>
            </div>

            <ol className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  className={`${card} relative flex flex-col gap-2 p-5 pr-14 md:p-6 md:pr-16`}
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-5 right-5 font-mono text-14 font-semibold text-muted md:top-6 md:right-6"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-20 font-semibold">
                    <span className="sr-only">Step {i + 1}: </span>
                    {s.title}
                  </h3>
                  <p className="text-16 text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4. Report showcase */}
        <section
          id="report-showcase"
          aria-labelledby="showcase-title"
          className="border-y border-line bg-wash py-16 md:py-24"
        >
          <div
            className={`${container} grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12`}
          >
            <div className="flex flex-col gap-6 lg:col-span-5">
              <h2 id="showcase-title" className={sectionTitle}>
                A report your clients will actually read
              </h2>
              <p className="hidden text-16 text-muted lg:block">
                Laid out like a surveyor&rsquo;s inspection instead of a wall
                of developer jargon, so business owners understand why a fix
                matters.
              </p>
              <ul className="flex flex-col gap-4">
                {showcasePoints.map((p) => (
                  <li key={p.title} className="flex items-start gap-3">
                    <Check
                      className="mt-1 size-5 shrink-0 text-good"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="text-16 font-semibold">{p.title}</span>
                      <p className="text-14 text-muted">{p.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <AnnotatedReport />
              <ol className="mt-4 flex flex-col gap-1.5 text-14 text-muted lg:hidden">
                {showcasePoints.map((p, i) => (
                  <li key={p.note}>
                    <span className="font-mono font-semibold text-ink">
                      {i + 1}.
                    </span>{" "}
                    {p.note}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 5. White-label */}
        <section
          id="white-label"
          aria-labelledby="white-label-title"
          className="py-16 md:py-24"
        >
          <div
            className={`${container} grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12`}
          >
            <div className="flex flex-col gap-6 lg:col-span-5">
              <div>
                <h2 id="white-label-title" className={sectionTitle}>
                  White-label reports under your brand
                </h2>
                <p className="mt-3 text-16 text-muted">
                  Send prospect and client audits that look like your studio
                  built them from scratch.
                </p>
              </div>
              <ul className="flex flex-col gap-2 text-16">
                {whiteLabel.map(({ label, icon: Icon }) => (
                  <li key={label} className="flex items-center gap-2">
                    <Icon
                      className="size-4 shrink-0 text-accent-deep"
                      aria-hidden="true"
                    />
                    {label}
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-12 lg:col-span-7">
              <BrandedPdf />
              <BrandingSettings />
            </div>
          </div>
        </section>

        {/* 6. Pricing banner */}
        <section
          id="pricing"
          aria-labelledby="pricing-title"
          className="border-y border-line bg-wash py-12 md:py-16"
        >
          <div
            className={`${container} flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-12`}
          >
            <div className="max-w-[60ch]">
              <h2 id="pricing-title" className={sectionTitle}>
                Paid plans start at{" "}
                <span className="font-mono tabular-nums">
                  {formatPrice(Math.min(...PACKS.map((p) => p.priceCents)))}
                </span>
              </h2>
              <p className="mt-2 text-16 text-muted">
                Your first {FREE_AUDITS} audits are free. After that, buy a credit pack that
                never expires, or go Pro for unlimited white-label reports.
              </p>
            </div>
            <Link
              href="/pricing"
              className="group inline-flex h-12 shrink-0 items-center justify-center gap-2 self-stretch rounded-sm border border-ink px-6 text-16 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-ink hover:text-paper md:self-auto"
            >
              See pricing
              <ArrowRight
                className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </section>

        {/* 7. FAQ */}
        <section aria-labelledby="faq-title" className="py-16 md:py-24">
          <div className="mx-auto max-w-[760px] px-5 md:px-6">
            <h2
              id="faq-title"
              className={`${sectionTitle} mb-6 md:mb-12 md:text-center`}
            >
              Frequently asked questions
            </h2>
            <div className="flex flex-col gap-3 md:gap-4">
              {faqs.map((f) => (
                <details key={f.q} className={`${card} group`}>
                  <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-sm px-4 text-16 font-semibold md:p-6">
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

        {/* 8. Final CTA */}
        <section
          aria-labelledby="cta-title"
          className="on-accent bg-accent py-16 text-accent-ink md:py-24"
        >
          <div className="mx-auto flex max-w-[760px] flex-col items-center gap-6 px-5 text-center md:gap-8 md:px-6">
            <h2
              id="cta-title"
              className="text-28 font-semibold tracking-[-0.02em] text-balance md:text-44"
            >
              Find what&rsquo;s wrong with any website in a minute.
            </h2>
            <div className="w-full max-w-[560px] text-left">
              <UrlInput id="cta-url" variant="onAccent" />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      <StickyCta targetId="hero-audit" />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Hero: the top of a report in a browser frame (frame hidden on phones) */

function HeroReportPreview() {
  return (
    <figure
      aria-label={`Sample report for ${SAMPLE_DOMAIN}`}
      className={`${card} overflow-hidden`}
    >
      {/* Browser chrome */}
      <div className="hidden items-center justify-between gap-4 border-b border-line bg-wash px-4 py-2 sm:flex">
        <div className="flex gap-1" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
        </div>
        <span className="rounded-sm border border-line bg-paper px-4 py-1 font-mono text-14 text-muted">
          webauth.app/r/northstar-studio
        </span>
        <span className="text-14 text-muted">{SAMPLE_DATE}</span>
      </div>

      <div className="flex flex-col gap-6 p-4 sm:p-8">
        {/* Score + category bars */}
        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12 sm:border-b sm:border-line sm:pb-6">
          <div className="flex items-center gap-4 rounded-sm border border-line bg-wash p-4 sm:col-span-4 sm:flex-col sm:justify-center">
            <ScoreRing score={overall} animate className="size-20 sm:size-28" />
            <p className="font-mono text-14 text-muted sm:hidden">
              {SAMPLE_DOMAIN}
            </p>
          </div>

          <dl className="flex flex-col gap-3 sm:col-span-8 sm:gap-4">
            {categories.map((c) => {
              const b = bandOf(c.score);
              return (
                <div key={c.name} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-14">
                    <dt>{c.name}</dt>
                    <dd className={`font-mono font-semibold tabular-nums ${b.text}`}>
                      {c.score}
                    </dd>
                  </div>
                  <div className="h-2 bg-wash" aria-hidden="true">
                    <div className={`h-full ${b.fill}`} style={{ width: `${c.score}%` }} />
                  </div>
                </div>
              );
            })}
          </dl>
        </div>

        {/* Top fixes */}
        <div className="flex flex-col gap-2 border-t border-line pt-4 sm:border-t-0 sm:pt-0">
          <div className="flex items-center justify-between">
            <p className="text-14 font-semibold">Top fixes</p>
            <span className="hidden text-14 text-muted sm:inline">Ranked by impact</span>
          </div>
          <ol className="flex flex-col gap-2">
            {topFixes.map((f) => (
              <li
                key={f.title}
                className="flex items-center justify-between gap-4 rounded-sm border border-line bg-wash p-3 sm:p-4"
              >
                <span className="text-14">{f.title}</span>
                <span
                  className={`shrink-0 rounded-sm border border-line bg-paper px-2 py-0.5 text-14 font-semibold ${severityColor[f.severity]}`}
                >
                  {f.severity}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Report showcase: annotated mockup. Text callouts on desktop,        */
/* numbered markers with a legend below on smaller screens.            */

function Callout({ n, label }: { n: number; label: string }) {
  return (
    <>
      <span className="hidden shrink-0 rounded-sm bg-accent-soft px-2 py-0.5 text-14 font-semibold text-accent-soft-ink lg:inline">
        {label}
      </span>
      <span
        aria-hidden="true"
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm bg-ink font-mono text-14 font-semibold text-paper lg:hidden"
      >
        {n}
      </span>
    </>
  );
}

function AnnotatedReport() {
  const band = bandOf(overall);
  return (
    <figure
      aria-label="Annotated sample report"
      className={`${card} flex flex-col gap-4 p-4 md:gap-6 md:p-6`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="hidden text-14 text-muted md:block">Inspection report</p>
          <p className="text-16 font-semibold md:text-20">{SAMPLE_DOMAIN}</p>
        </div>
        <div className="flex items-center gap-2">
          <Callout n={3} label="Share link" />
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 text-14 font-semibold text-accent-ink">
            <Link2 className="size-4" aria-hidden="true" />
            Share report
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-sm border border-line bg-wash p-3 md:p-4">
        <div className="flex items-center gap-3 md:gap-4">
          <span
            className={`font-mono text-28 leading-none font-semibold tracking-[-0.03em] tabular-nums md:text-44 ${band.text}`}
          >
            {overall}
          </span>
          <div>
            <p className="text-14 md:font-semibold">Good foundation, slow on phones</p>
            <p className="hidden text-14 text-muted md:block">
              Weighted across 4 categories
            </p>
          </div>
        </div>
        <Callout n={1} label="Score" />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-14 font-semibold">
            <span className="font-mono">01</span> · Images are much larger than
            they need to be
          </p>
          <Callout n={2} label="Ranked fixes" />
        </div>
        <p className="hidden text-14 text-muted md:block">
          Adds about 3.1s to load time on phones. Slow pages lose visitors
          before they read your offer.
        </p>
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* White-label: branded PDF page and the settings that produce it      */

function BrandedPdf() {
  const b = bandOf(91);
  return (
    <figure
      aria-label="White-label PDF example"
      className="flex flex-col justify-between gap-4 rounded-sm border border-line bg-wash p-4 sm:col-span-7 md:gap-6 md:p-6"
    >
      <div className="flex items-center justify-between border-b border-line pb-3 md:pb-4">
        <span className="inline-flex items-center gap-2 text-14 font-semibold">
          <span
            aria-hidden="true"
            className="inline-flex size-7 items-center justify-center rounded-sm bg-ink font-mono text-14 text-paper"
          >
            A
          </span>
          Acme Digital
        </span>
        <span className="text-14 text-muted">PDF · Page 1</span>
      </div>
      <div className="flex items-center gap-4">
        <span className={`font-mono text-28 font-semibold tabular-nums md:text-44 ${b.text}`}>
          91
        </span>
        <span className="text-14 text-muted">Prepared for client.com</span>
      </div>
      <div className="hidden flex-col gap-1.5 md:flex" aria-hidden="true">
        <div className="h-3 w-3/4 bg-line" />
        <div className="h-3 w-full bg-line" />
        <div className="h-3 w-5/6 bg-line" />
      </div>
      <p className="border-t border-line pt-2 text-14 text-muted">
        Prepared by Acme Digital · acmedigital.co
      </p>
    </figure>
  );
}

function BrandingSettings() {
  return (
    <div
      aria-hidden="true"
      className={`${card} flex flex-col gap-3 p-4 sm:col-span-5 md:gap-4 md:p-6`}
    >
      <p className="text-14 font-semibold">Branding settings</p>

      <div className="hidden flex-col items-center gap-1 rounded-sm border border-dashed border-line bg-wash p-4 text-center sm:flex">
        <ImageIcon className="size-5 text-muted" />
        <span className="text-14">Upload logo</span>
        <span className="text-14 text-muted">SVG or PNG</span>
      </div>
      <div className="flex items-center justify-between sm:hidden">
        <span className="text-14 text-muted">Logo</span>
        <span className="rounded-sm border border-line bg-wash px-3 py-1 text-14">
          Upload SVG / PNG
        </span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-14 text-muted">Accent color</span>
        <span className="inline-flex items-center gap-2 rounded-sm border border-line bg-wash px-2 py-1">
          <span className="size-3.5 rounded-sm bg-accent" />
          <span className="font-mono text-14">#E65BC4</span>
        </span>
      </div>

      <div className="hidden items-center justify-between border-t border-line pt-3 sm:flex">
        <span className="text-14">Hide WebAuth mark</span>
        <span className="inline-flex h-5 w-9 items-center justify-end rounded-sm bg-accent p-0.5">
          <span className="size-4 rounded-sm bg-paper" />
        </span>
      </div>
    </div>
  );
}
