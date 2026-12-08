import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

// Split-screen frame shared by the sign-in and sign-up pages: brand panel
// on the left (compact header on phones), form panel on the right.
export function AuthShell({
  headline,
  subhead,
  legalLead,
  children,
}: {
  headline: string;
  subhead: string;
  legalLead: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen flex-1 grid-cols-1 grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <aside className="border-b border-line lg:min-h-screen lg:border-r lg:border-b-0 lg:bg-wash">
        {/* Sticky and one screen tall on desktop: when the form is taller than
            the window (sign-up), the headline stays in view instead of being
            centered in the full page height and pushed off screen. */}
        <div className="flex flex-col gap-4 px-5 py-4 lg:sticky lg:top-0 lg:max-h-screen lg:min-h-0 lg:gap-12 lg:p-16">
          <Link href="/" aria-label="WebAuth home" className="self-start rounded-sm">
            <Logo height={26} priority />
          </Link>

          <div className="hidden max-w-[440px] flex-col gap-4 lg:flex lg:pt-[8vh]">
            <p className="text-44 font-bold tracking-[-0.02em] text-balance">{headline}</p>
            <p className="text-20 text-muted text-pretty">{subhead}</p>
          </div>
        </div>
      </aside>

      <main className="flex flex-col justify-between gap-6 px-5 py-6 sm:p-12 lg:min-h-screen lg:p-16">
        <div className="hidden h-6 lg:block" aria-hidden="true" />

        <div className="mx-auto my-auto w-full max-w-[400px]">{children}</div>

        <p className="text-center text-14 text-muted">
          {legalLead} you agree to the{" "}
          <Link href="/terms" className="underline hover:text-ink">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-ink">
            Privacy Policy
          </Link>
          .
        </p>
      </main>
    </div>
  );
}

// Passes the URL typed on the landing page between the auth pages, so the
// first audit can start right after sign-in or sign-up.
export function withAuditUrl(path: string, url?: string) {
  return url ? `${path}?url=${encodeURIComponent(url)}` : path;
}

export function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
