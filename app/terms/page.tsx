import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";
import { FREE_AUDITS, PRO, formatPrice } from "@/lib/pricing";
import { PRO_HOURLY_CAP } from "@/lib/entitlements";

export const metadata: Metadata = {
  title: "Terms of Service: WebAuth",
  description: "The terms for using WebAuth.",
};

const { product, operator, contactEmail, governingLaw, minimumAge } = LEGAL;
const mail = `mailto:${contactEmail}`;

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated={LEGAL.termsUpdated}
      intro={
        <>
          <p>
            These terms are an agreement between you and {operator} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) for using{" "}
            {product}, the website audit service at this site (the &ldquo;Service&rdquo;). By creating an account or
            using the Service you agree to them. If you use {product} for a business, you agree on its behalf and
            confirm you can.
          </p>
          <p>
            How we handle personal data is described in our <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </>
      }
    >
      <Section id="service" title="1. The Service">
        <p>
          {product} checks a public web page you submit for speed, search basics, accessibility and security, and turns
          the results into a scored report with suggested fixes. Reports can be shared by link and, on Pro, branded with
          your logo and exported as PDF.
        </p>
        <p>
          Reports are generated automatically, partly from third-party data such as Google PageSpeed Insights. They are
          informational: scores can vary between runs, a check can miss a problem or report one that isn&apos;t there,
          and following a suggested fix is your decision. Nothing in a report is legal, security or professional advice.
        </p>
      </Section>

      <Section id="accounts" title="2. Your account">
        <ul>
          <li>You must be at least {minimumAge} years old to use the Service.</li>
          <li>Give accurate account and company details, and keep them up to date in Settings.</li>
          <li>
            Keep your password safe. You are responsible for what happens under your account; tell us at once at{" "}
            <a href={mail}>{contactEmail}</a> if you think someone else has used it.
          </li>
          <li>
            One person, one account. The {FREE_AUDITS} free audits are for each person once; creating accounts to
            collect more is not allowed.
          </li>
        </ul>
      </Section>

      <Section id="acceptable-use" title="3. Acceptable use">
        <p>
          To run an audit, our servers fetch the page you submit, its robots.txt and sitemap, and check a limited number
          of the links on it, identifying themselves as <code className="font-mono text-14">WebAuthBot</code>. You agree
          not to:
        </p>
        <ul>
          <li>use the Service to overload, attack or probe sites, or to reach systems that are not public;</li>
          <li>try to get around our usage limits, credits, rate limits or security measures;</li>
          <li>
            scrape, resell or bulk-download the Service, or access it by automated means other than as we provide;
          </li>
          <li>
            upload a logo or company name you don&apos;t have the right to use, or brand a report to pretend it comes
            from someone else;
          </li>
          <li>use reports to mislead people, or break any law while using the Service.</li>
        </ul>
        <p>We may refuse an audit, or limit or suspend access, to protect the Service, other users or third parties.</p>
      </Section>

      <Section id="plans" title="4. Credits, Pro and payments">
        <ul>
          <li>
            <strong>Credits.</strong> One audit uses one credit. Credits never expire, have no cash value and can&apos;t
            be transferred. If an audit fails because the site couldn&apos;t be reached or our checks errored, the
            credit is returned automatically.
          </li>
          <li>
            <strong>Pro</strong> is a subscription at {formatPrice(PRO.priceCents)} a month (plus any applicable tax),
            billed in advance and renewing every month until you cancel. Its audits are subject to fair use: up to{" "}
            {PRO.fairUseCap} a month and {PRO_HOURLY_CAP} an hour.
          </li>
          <li>
            <strong>Cancelling.</strong> Cancel any time from Billing. Pro stays active until the end of the period
            you&apos;ve paid for and then stops; we don&apos;t refund partial months.
          </li>
          <li>
            <strong>Refunds.</strong> Purchases are non-refundable except where the law requires otherwise or we decide
            to. If you think you were charged by mistake, contact us within 30 days.
          </li>
          <li>
            <strong>Payments</strong> are processed by Stripe. We don&apos;t see or store your full card details.
          </li>
          <li>
            <strong>Price changes.</strong> We may change prices. A new Pro price applies from your next billing period
            after we&apos;ve told you by email at least 14 days ahead; you can cancel before it takes effect.
          </li>
        </ul>
      </Section>

      <Section id="content" title="5. Your content and reports">
        <p>
          You keep the rights to what you give us: the URLs you submit, and your logo, company name and colors. You
          grant us a licence to store, process and display that content only as needed to run the Service, for example
          to show your logo on reports you create.
        </p>
        <p>
          Reports you create are yours to use and share, including with clients. Each report has an unlisted link:
          anyone who has the link can open it, so share it with care. We ask search engines not to index reports.
        </p>
      </Section>

      <Section id="ours" title="6. Our rights">
        <p>
          The Service, its software, design and the {product} name and logo belong to us or our licensors. These terms
          don&apos;t give you any right to them beyond using the Service as described here. If you send us feedback, we
          may use it without owing you anything.
        </p>
      </Section>

      <Section id="ending" title="7. Ending your use">
        <p>
          You can stop using the Service at any time and ask us to delete your account at{" "}
          <a href={mail}>{contactEmail}</a>. Cancel any Pro subscription first. Unused credits are lost when an account
          is deleted.
        </p>
        <p>
          We may suspend or close an account that breaks these terms, or if we have to by law. Where reasonable we will
          tell you first and explain why. If we close your account without cause, we will refund unused credits and the
          unused part of a paid Pro period.
        </p>
        <p>
          We may change or discontinue features. If we shut the Service down entirely, we will give 30 days&apos;
          notice.
        </p>
      </Section>

      <Section id="disclaimers" title="8. Disclaimers">
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent the law allows, we
          make no warranties, express or implied, including that the Service will be uninterrupted or error-free or that
          reports will be accurate or complete, and we disclaim implied warranties of merchantability, fitness for a
          particular purpose and non-infringement.
        </p>
      </Section>

      <Section id="liability" title="9. Limitation of liability">
        <p>
          To the extent the law allows, we are not liable for indirect, incidental, special, consequential or punitive
          damages, or for lost profits, revenue, data or business, arising from the Service or a report. Our total
          liability for any claim about the Service is limited to the greater of the amount you paid us in the 12 months
          before the claim and US$50.
        </p>
        <p>
          Nothing in these terms limits liability that can&apos;t be limited by law, such as for fraud, or for death or
          personal injury caused by negligence, and nothing removes rights you have as a consumer under the law where
          you live.
        </p>
      </Section>

      <Section id="indemnity" title="10. Indemnity">
        <p>
          If you use the Service for a business, you will cover our reasonable costs from claims by third parties that
          arise from your breach of these terms or from content you provide, such as a logo you weren&apos;t allowed to
          use.
        </p>
      </Section>

      <Section id="law" title="11. Governing law and disputes">
        <p>
          These terms are governed by the laws of {governingLaw}, without regard to conflict-of-law rules, and disputes
          go to the courts there. If you are a consumer, you can also bring a claim in the courts where you live, and
          the mandatory consumer laws of your country still apply. Before going to court, please contact us so we can
          try to sort it out.
        </p>
      </Section>

      <Section id="changes" title="12. Changes to these terms">
        <p>
          We may update these terms. For changes that matter, we will email account holders at least 14 days before they
          take effect. Using the Service after that means you accept the new terms; if you don&apos;t, stop using it and
          you may close your account.
        </p>
      </Section>

      <Section id="general" title="13. General">
        <p>
          These terms and the Privacy Policy are the whole agreement between us about the Service. If part of them
          can&apos;t be enforced, the rest still applies. Not enforcing a term isn&apos;t a waiver of it. You can&apos;t
          transfer these terms without our consent; we may transfer them as part of a sale or reorganisation of the
          Service.
        </p>
      </Section>

      <Section id="contact" title="14. Contact">
        <p>
          {operator}, {LEGAL.operatorAddress}. Email <a href={mail}>{contactEmail}</a>.
        </p>
      </Section>
    </LegalPage>
  );
}
