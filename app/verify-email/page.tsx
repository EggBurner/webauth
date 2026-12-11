import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CircleAlert, MailCheck } from "lucide-react";
import { firstParam } from "@/components/AuthShell";
import { primaryButton, secondaryButton } from "@/components/AuthControls";
import { Logo } from "@/components/Logo";
import { FREE_AUDITS } from "@/lib/pricing";

// Where /api/auth/verify-email sends people after opening the link.
// ?status= is verified | already | expired | invalid | error.

export const metadata: Metadata = {
  title: "Verify your email: WebAuth",
  robots: { index: false },
};

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center px-5 md:px-6">
          <Link href="/" aria-label="WebAuth home" className="rounded-sm">
            <Logo height={26} priority />
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-5 py-16 md:py-24">
        <div className="w-full max-w-[440px]">
          <Suspense fallback={null}>
            <Result searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

const copy = {
  verified: {
    ok: true,
    heading: "Your email is verified",
    body: `Your ${FREE_AUDITS} free audits are in your account. Paste a URL on the dashboard to run the first one.`,
  },
  already: {
    ok: true,
    heading: "Your email is already verified",
    body: "Nothing else to do. Your free audits are in your account.",
  },
  expired: {
    ok: false,
    heading: "That link has expired",
    body: "Links work for 24 hours. Sign in and ask for a new one from the dashboard.",
  },
  invalid: {
    ok: false,
    heading: "That link doesn't work",
    body: "It may have been used already or copied only in part. Sign in and ask for a new one from the dashboard.",
  },
  error: {
    ok: false,
    heading: "We couldn't verify your email",
    body: "Something went wrong on our side. Open the link again in a minute.",
  },
} as const;

async function Result({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const status = firstParam((await searchParams).status);
  const { ok, heading, body } = copy[status as keyof typeof copy] ?? copy.invalid;
  const Icon = ok ? MailCheck : CircleAlert;

  return (
    <div className="flex flex-col gap-6">
      <Icon className={`size-10 ${ok ? "text-good" : "text-bad"}`} strokeWidth={1.75} aria-hidden="true" />
      <div className="flex flex-col gap-2">
        <h1 className="text-28 font-bold tracking-[-0.01em] text-balance">{heading}</h1>
        <p className="text-16 text-muted text-pretty">{body}</p>
      </div>
      {/* A full page load, so the dashboard reads the new balance. Signed-out
          visitors are sent to /signin by the proxy. */}
      <a href="/dashboard" className={ok ? primaryButton : secondaryButton}>
        Go to the dashboard
      </a>
    </div>
  );
}
