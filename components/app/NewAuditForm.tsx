"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Spinner } from "@/components/AuthControls";
import { normalizeAuditUrl } from "@/lib/audit-url";
import type { AuditAccess } from "@/lib/dashboard";
import { FREE_AUDITS, PRO } from "@/lib/pricing";

const button =
  "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-sm px-6 text-16 font-semibold transition-colors duration-150 ease-out";
const accentButton = `${button} bg-accent text-accent-ink hover:bg-accent-deep hover:text-accent-deep-ink disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-accent disabled:hover:text-accent-ink`;

// The answers POST /api/audits can give that the user can do something about.
const SERVER_ERRORS: Record<number, string> = {
  401: "Your session ended. Sign in again to run an audit.",
  402: "You're out of audits.",
  429: "Pro runs up to 10 audits an hour. Try again in a few minutes.",
};

export function NewAuditForm({
  access,
  pro,
  initialUrl,
}: {
  access: AuditAccess;
  pro: boolean;
  initialUrl?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const disabled = access === "verify" || access === "capped";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("url") as HTMLInputElement;
    const result = normalizeAuditUrl(input.value);
    if (result.error) {
      setError(result.error);
      input.focus();
      return;
    }

    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: result.url }),
      });
      const data: { id?: string; error?: string } = await res.json().catch(() => ({}));
      if (res.ok && data.id) {
        router.push(`/audits/${data.id}`);
        return;
      }
      setError(data.error ?? SERVER_ERRORS[res.status] ?? "We couldn't start the audit. Try again.");
    } catch {
      setError("We couldn't reach WebAuth. Check your connection and try again.");
    }
    setPending(false);
  }

  const note = {
    ready: pro ? "Included in Pro" : "Costs 1 audit",
    verify: `Verify your email to get your ${FREE_AUDITS} free audits.`,
    empty: "You're out of audits.",
    capped: `You've run this month's ${PRO.fairUseCap} audits. The count resets on the 1st.`,
  }[access];

  return (
    <section
      aria-label="Run a new audit"
      className={`flex flex-col gap-3 rounded-sm border border-line p-4 sm:p-6 ${disabled ? "bg-wash" : "bg-paper"}`}
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:gap-3">
        <label htmlFor="dashboard-url" className="sr-only">
          Website address to audit
        </label>
        <input
          id="dashboard-url"
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          placeholder="yourclient.com"
          defaultValue={initialUrl}
          disabled={disabled || pending}
          aria-invalid={error ? true : undefined}
          aria-describedby="dashboard-url-note"
          onChange={() => error && setError(null)}
          className="h-12 w-full min-w-0 rounded-sm border border-line bg-wash px-4 font-mono text-16 text-ink placeholder:text-muted transition-colors duration-150 ease-out hover:border-muted focus:bg-paper focus-visible:border-accent-deep disabled:cursor-not-allowed disabled:bg-paper disabled:text-muted disabled:hover:border-line aria-[invalid=true]:border-bad sm:flex-1"
        />
        {access === "empty" ? (
          // TODO (Stripe step): point at /billing once checkout exists.
          <Link href="/pricing" className={accentButton}>
            Buy audits
          </Link>
        ) : disabled ? (
          <button type="submit" disabled className={`${button} cursor-not-allowed border border-line bg-paper text-muted`}>
            Run audit
          </button>
        ) : (
          <button type="submit" disabled={pending} className={accentButton}>
            {pending && <Spinner />}
            {pending ? "Starting audit" : "Run audit"}
          </button>
        )}
      </form>

      <div id="dashboard-url-note" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-14">
        {error ? (
          <span role="alert" className="font-semibold text-bad">
            {error}
          </span>
        ) : (
          <span className={access === "empty" ? "font-semibold text-bad" : "text-muted"}>{note}</span>
        )}
        <span className="text-muted">Takes about a minute.</span>
      </div>
    </section>
  );
}
