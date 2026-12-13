import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy: WebAuth",
  description: "What WebAuth collects, why, who processes it and how to get it deleted.",
};

const { product, operator, operatorAddress, contactEmail, minimumAge } = LEGAL;
const mail = `mailto:${contactEmail}`;

// Keep this in step with what the code actually stores and sends. If you
// add analytics, a new email type or a new processor, update it here.
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated={LEGAL.privacyUpdated}
      intro={
        <>
          <p>
            This policy explains what personal data {product} collects, why, who helps us process it and the choices you
            have. {operator} is responsible for that data (the &ldquo;controller&rdquo;). Questions go to{" "}
            <a href={mail} className="font-semibold text-accent-deep hover:underline">
              {contactEmail}
            </a>
            .
          </p>
          <p>
            The short version: we collect what we need to run your account and your audits, we don&apos;t sell it, we
            don&apos;t use advertising or analytics trackers, and you can ask us to delete it.
          </p>
        </>
      }
    >
      <Section id="collect" title="1. What we collect">
        <ul>
          <li>
            <strong>Account details:</strong> your email address, your name if you give it, and your company name,
            address and team size.
          </li>
          <li>
            <strong>Sign-in:</strong> your password, stored only as a one-way argon2id hash we can&apos;t reverse. If
            you sign in with Google, we receive your name, email address and profile picture from Google.
          </li>
          <li>
            <strong>Audits:</strong> the web addresses you submit, the results of our checks and the reports made from
            them.
          </li>
          <li>
            <strong>Branding (Pro):</strong> the logo, company name and accent color you upload for white-label reports.
            Logos are stored at a public web address so they can be shown on shared reports and PDFs.
          </li>
          <li>
            <strong>Billing:</strong> your plan, credit balance and purchase history, and the customer and subscription
            IDs Stripe gives us. Card details go directly to Stripe; we never see or store them.
          </li>
          <li>
            <strong>Security records:</strong> failed sign-in and password-reset attempts, with the email address and IP
            address used, to stop password guessing and abuse.
          </li>
          <li>
            <strong>Technical logs:</strong> our hosting provider records standard request data, such as IP address,
            browser type and pages requested, to run and secure the site.
          </li>
        </ul>
        <p>
          The sites you audit: to run checks, we fetch publicly available pages from them. We don&apos;t collect
          personal data from those sites on purpose, and we keep only the check results.
        </p>
      </Section>

      <Section id="use" title="2. How we use it, and our legal basis">
        <ul>
          <li>
            <strong>To provide the Service</strong> (create your account, run audits, show and share reports, apply your
            branding, handle payments): necessary to perform our contract with you.
          </li>
          <li>
            <strong>To send service emails</strong>: email verification, password reset and notices about your account
            or changes to our terms. These are part of the Service; we don&apos;t send marketing email.
          </li>
          <li>
            <strong>To keep the Service secure</strong> (rate limits, preventing free-credit abuse and fraud): our
            legitimate interest in protecting the Service and its users.
          </li>
          <li>
            <strong>To meet legal obligations</strong>, such as keeping payment records for tax purposes.
          </li>
        </ul>
        <p>We don&apos;t sell your personal data, share it for advertising, or use it to train AI models.</p>
      </Section>

      <Section id="processors" title="3. Who processes it for us">
        <p>We use these providers, each only for the job described and under their own data-protection terms:</p>
        <ul>
          <li>
            <strong>Vercel</strong>: hosting, and storage of uploaded logos.
          </li>
          <li>
            <strong>Neon</strong>: our database.
          </li>
          <li>
            <strong>Stripe</strong>: payments, subscriptions and invoices.
          </li>
          <li>
            <strong>Brevo</strong>: sending our emails.
          </li>
          <li>
            <strong>Google</strong>: &ldquo;Continue with Google&rdquo; sign-in, if you use it, and PageSpeed Insights,
            which receives the web address of each page you audit.
          </li>
        </ul>
        <p>
          We may also disclose data when the law requires it, to protect our rights or users&apos; safety, or to a buyer
          if the Service is sold, who would then be bound by this policy.
        </p>
      </Section>

      <Section id="reports" title="4. Shared reports">
        <p>
          Each finished report gets an unlisted link. Anyone who has the link can see the report, including the audited
          address and, on white-label reports, your logo and company name. We ask search engines not to index reports,
          but we can&apos;t control who you or your recipients forward a link to.
        </p>
      </Section>

      <Section id="cookies" title="5. Cookies">
        <p>
          We use only the cookies needed to keep you signed in and to protect sign-in (for example, during Google
          sign-in). We don&apos;t use advertising, analytics or tracking cookies, so we don&apos;t show a cookie banner.
        </p>
      </Section>

      <Section id="retention" title="6. How long we keep it">
        <ul>
          <li>Account, audit and branding data: while your account exists.</li>
          <li>Failed sign-in and password-reset records: deleted automatically after about a day.</li>
          <li>Email verification and password-reset links: expire after 24 hours and 1 hour.</li>
          <li>
            Payment records: kept as long as tax and accounting law requires (often several years), even after your
            account is deleted.
          </li>
        </ul>
        <p>
          When you ask us to delete your account, we delete your account, audits, reports and logos within 30 days,
          except what we must keep by law. Copies in backups are overwritten on their normal schedule.
        </p>
      </Section>

      <Section id="rights" title="7. Your choices and rights">
        <p>
          You can see and correct your name and company details in <Link href="/settings">Settings</Link>, and change
          your branding on <Link href="/branding">Branding</Link>. Depending on where you live, you may also have the
          right to:
        </p>
        <ul>
          <li>get a copy of your personal data, in a portable format;</li>
          <li>have it corrected or deleted;</li>
          <li>object to or restrict how we use it;</li>
          <li>complain to your data-protection authority.</li>
        </ul>
        <p>
          To use any of these, email <a href={mail}>{contactEmail}</a> from your account&apos;s email address, or use
          the <Link href="/contact?topic=privacy">contact form</Link>. We answer within 30 days and don&apos;t charge
          for it. We don&apos;t sell or &ldquo;share&rdquo; personal data as those terms are defined in California law.
        </p>
      </Section>

      <Section id="security" title="8. Security">
        <p>
          Connections are encrypted with HTTPS, passwords are hashed with argon2id, reset and verification links are
          single-use and short-lived, and changing your password or using &ldquo;Sign out everywhere&rdquo; ends all
          your sessions. No system is perfectly secure; if a breach affects your data, we will tell you and the
          authorities as the law requires.
        </p>
      </Section>

      <Section id="transfers" title="9. International transfers">
        <p>
          Our providers may process data in the United States and other countries. Where data from the EU, UK or
          Switzerland is transferred, we rely on our providers&apos; safeguards, such as the EU Standard Contractual
          Clauses or the EU-US Data Privacy Framework.
        </p>
      </Section>

      <Section id="children" title="10. Children">
        <p>
          {product} is for businesses and isn&apos;t meant for anyone under {minimumAge}. We don&apos;t knowingly
          collect their data; if you think a child has given us data, contact us and we will delete it.
        </p>
      </Section>

      <Section id="changes" title="11. Changes to this policy">
        <p>
          We will update this page when our practices change, and email account holders before changes that matter take
          effect.
        </p>
      </Section>

      <Section id="contact" title="12. Contact">
        <p>
          {operator}, {operatorAddress}. Email <a href={mail}>{contactEmail}</a>.
        </p>
      </Section>
    </LegalPage>
  );
}
