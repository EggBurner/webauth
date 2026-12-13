import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { firstParam } from "@/components/AuthShell";
import { ContactForm } from "@/components/ContactForm";
import { SessionSiteHeader } from "@/components/SessionSiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CONTACT_TOPICS } from "@/lib/contact";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Contact: WebAuth",
  description: "Questions about audits, Pro or billing? Send us a message.",
};

const link = "font-semibold text-accent-deep hover:underline";

// ?topic=privacy (etc.) preselects the topic, e.g. from the privacy policy.
export default function ContactPage({ searchParams }: PageProps<"/contact">) {
  const form = (topic?: string) => (
    <ContactForm topics={CONTACT_TOPICS} initialTopic={topic} fallbackEmail={LEGAL.contactEmail} />
  );

  return (
    <>
      <Suspense fallback={<SiteHeader />}>
        <SessionSiteHeader />
      </Suspense>
      <main className="flex-1">
        <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-8 px-5 py-10 md:grid-cols-12 md:gap-12 md:px-6 md:py-16">
          <div className="flex flex-col gap-4 md:col-span-5">
            <h1 className="text-28 font-bold tracking-[-0.01em] text-ink md:text-44 md:tracking-[-0.02em]">
              Get in touch
            </h1>
            <p className="text-16 text-muted">
              Questions about a report, Pro for your agency, billing or your data: send a message and you&apos;ll get a
              reply from the person who builds {LEGAL.product}, usually within two working days.
            </p>
            <div className="flex flex-col gap-3 border-t border-line pt-4 text-16">
              <p className="flex items-center gap-2 text-ink">
                <Mail className="size-4 text-muted" strokeWidth={2} aria-hidden="true" />
                <a href={`mailto:${LEGAL.contactEmail}`} className={link}>
                  {LEGAL.contactEmail}
                </a>
              </p>
              <p className="text-14 text-muted">
                Billing questions go faster if you write from your account&apos;s email. To cancel Pro, use{" "}
                <Link href="/billing" className={link}>
                  Billing
                </Link>
                ; to change your details, use{" "}
                <Link href="/settings" className={link}>
                  Settings
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="md:col-span-7">
            <Suspense fallback={form()}>
              <WithTopic searchParams={searchParams} render={form} />
            </Suspense>
          </div>
        </div>
      </main>
      <SiteFooter className="pb-6 md:pb-0" />
    </>
  );
}

async function WithTopic({
  searchParams,
  render,
}: Pick<PageProps<"/contact">, "searchParams"> & { render: (topic?: string) => ReactNode }) {
  const params = await searchParams;
  return render(firstParam(params.topic));
}
