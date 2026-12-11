"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@/components/AuthControls";
import type { ResendResult } from "@/lib/auth/verification-limits";

// "Resend link" with a countdown. The server answers every request with
// retryAfter, so the countdown always matches what it will accept.

function formatWait(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m}m ${String(s).padStart(2, "0")}s` : `${m}m`;
}

// Lives in the dashboard's "Verify your email" banner.
export function ResendVerification({
  initialWait,
}: {
  // Seconds before the first resend is allowed.
  initialWait: number;
}) {
  const [wait, setWait] = useState(initialWait);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setPending(true);
    setMessage(null);
    let result: ResendResult;
    try {
      const res = await fetch("/api/auth/verify-email/resend", { method: "POST" });
      result = await res.json();
    } catch {
      setPending(false);
      setMessage({ text: "We couldn't reach WebAuth. Check your connection and try again.", error: true });
      return;
    }
    setPending(false);
    if (result.retryAfter) setWait(result.retryAfter);

    if (result.ok) {
      setMessage({ text: "Sent again. It can take a minute to arrive, so check spam too." });
      return;
    }
    switch (result.error) {
      case "verified":
        // Verified in another tab: reload so the page shows the new state.
        window.location.reload();
        return;
      case "rate_limited":
        setMessage({ text: "You've asked for a few links already. Try again when the timer runs out.", error: true });
        return;
      case "signed_out":
        setMessage({ text: "Sign in again to get a new link.", error: true });
        return;
      default:
        setMessage({ text: "We couldn't send the email. Try again in a minute.", error: true });
    }
  }

  const label = pending ? "Sending" : wait > 0 ? `Resend link in ${formatWait(wait)}` : "Resend link";
  const disabled = pending || wait > 0;

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={resend}
        disabled={disabled}
        className="inline-flex items-center gap-2 rounded-sm text-14 font-semibold text-accent-deep tabular-nums hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
      >
        {pending && <Spinner />}
        {label}
      </button>
      <p role="status" className={`text-14 empty:hidden ${message?.error ? "text-bad" : "text-muted"}`}>
        {message?.text ?? ""}
      </p>
    </div>
  );
}
