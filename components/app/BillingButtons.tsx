"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Spinner } from "@/components/AuthControls";
// Type-only: erased at build time, so the server-only module isn't bundled.
import type { PaidPlan } from "@/lib/billing";

// Buttons that ask the server for a Stripe-hosted page (Checkout or the
// billing portal) and send the browser there.

export const accentButton =
  "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-sm bg-accent px-5 text-16 font-semibold text-accent-ink transition-colors duration-150 ease-out hover:bg-accent-deep hover:text-accent-deep-ink disabled:cursor-not-allowed disabled:opacity-70";
export const outlineButton =
  "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-sm border border-ink px-5 text-16 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-70";

function useRedirectTo(endpoint: string) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Browser Back from Stripe can restore this page from the bfcache with the
  // spinner still showing; clear it when that happens.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setPending(false);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  async function go(body: object = {}) {
    setPending(true);
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: { url?: string; error?: string } = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.assign(data.url);
        return; // keep the spinner while the browser leaves
      }
      setError(data.error ?? "Something went wrong. Try again.");
    } catch {
      setError("We couldn't reach WebAuth. Check your connection and try again.");
    }
    setPending(false);
  }

  return { pending, error, go };
}

export function CheckoutButton({
  plan,
  returnTo,
  className = accentButton,
  children,
}: {
  plan: PaidPlan;
  returnTo?: string;
  className?: string;
  children: ReactNode;
}) {
  const { pending, error, go } = useRedirectTo("/api/stripe/checkout");
  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" disabled={pending} onClick={() => go({ plan, returnTo })} className={className}>
        {pending && <Spinner />}
        {children}
      </button>
      {error && (
        <p role="alert" className="text-14 font-semibold text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

export function PortalButton({ className = outlineButton, children }: { className?: string; children: ReactNode }) {
  const { pending, error, go } = useRedirectTo("/api/stripe/portal");
  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" disabled={pending} onClick={() => go()} className={className}>
        {pending && <Spinner />}
        {children}
      </button>
      {error && (
        <p role="alert" className="text-14 font-semibold text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
