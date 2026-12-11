"use client";

import { useId, useState, type FormEvent } from "react";
import { normalizeAuditUrl as normalize } from "@/lib/audit-url";

const buttonStyles = {
  // Orchid fill with ink text: the one accent thing on a paper section.
  default:
    "bg-accent text-accent-ink hover:bg-accent-deep hover:text-accent-deep-ink active:bg-ink active:text-paper",
  // Inside the orchid CTA band the button flips to ink, like the Stitch design.
  onAccent:
    "bg-ink text-paper hover:bg-accent-deep hover:text-accent-deep-ink active:bg-paper active:text-ink",
};

export function UrlInput({
  id,
  variant = "default",
}: {
  id?: string;
  variant?: keyof typeof buttonStyles;
}) {
  const fallbackId = useId();
  const inputId = id ?? `url-${fallbackId}`;
  const errorId = `${inputId}-error`;
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const input = event.currentTarget.elements.namedItem(
      "url",
    ) as HTMLInputElement;
    const result = normalize(input.value);
    if (result.error) {
      event.preventDefault();
      setError(result.error);
      input.focus();
      return;
    }
    // Logged-out users go to sign-up with the URL kept, so the audit
    // starts right after (design.md 5.1).
    input.value = result.url!;
    setError(null);
  }

  return (
    <form
      action="/signup"
      method="get"
      noValidate
      onSubmit={onSubmit}
      className="w-full"
    >
      <label htmlFor={inputId} className="sr-only">
        Website address to audit
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={inputId}
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          placeholder="yourclient.com"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={() => error && setError(null)}
          className="h-12 w-full min-w-0 rounded-sm sm:flex-1 border border-line bg-paper px-4 font-mono text-16 text-ink placeholder:text-muted transition-colors duration-150 ease-out-soft hover:border-muted focus-visible:border-accent-deep aria-[invalid=true]:border-bad"
        />
        <button
          type="submit"
          className={`h-12 shrink-0 rounded-sm px-6 text-16 font-semibold transition-colors duration-150 ease-out-soft disabled:cursor-not-allowed disabled:bg-line disabled:text-muted ${buttonStyles[variant]}`}
        >
          Audit this site
        </button>
      </div>
      <p
        id={errorId}
        role="alert"
        className={`mt-2 min-h-[1.5em] text-14 empty:hidden ${variant === "onAccent" ? "font-semibold text-ink" : "text-bad"}`}
      >
        {error}
      </p>
    </form>
  );
}
