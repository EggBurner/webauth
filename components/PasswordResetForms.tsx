"use client";

import Link from "next/link";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  EMAIL,
  FormAlert,
  Spinner,
  field,
  label,
  primaryButton,
  textLink,
} from "@/components/AuthControls";

const MIN_PASSWORD = 8;

// /forgot-password: asks for a reset link. The confirmation is the same
// whether or not the email has an account.
export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("email") as HTMLInputElement;
    const email = input.value.trim();
    setFormError(null);
    if (!EMAIL.test(email)) {
      setEmailError("Enter a valid email address");
      input.focus();
      return;
    }
    setEmailError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error ?? "Something went wrong. Try again.");
        setLoading(false);
        return;
      }
      setSentTo(email);
    } catch {
      setFormError("Something went wrong. Try again.");
    }
    setLoading(false);
  }

  if (sentTo) {
    return (
      <div className="flex w-full flex-col gap-6">
        <MailCheck className="size-10 text-accent-deep" strokeWidth={1.75} aria-hidden="true" />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-28 font-bold tracking-[-0.01em]">Check your email</h1>
          <p className="text-16 text-muted text-pretty">
            If <span className="font-semibold text-ink">{sentTo}</span> has a WebAuth account, we sent it a link
            to choose a new password. The link expires in 1 hour.
          </p>
          {/* Shown to everyone, account or not, so it reveals nothing. */}
          <p className="text-16 text-muted text-pretty">
            Didn&apos;t get it? You may have signed up with a different email or with Google.
          </p>
        </div>
        <p className="text-14 text-muted">
          Nothing after a few minutes? Check spam, or{" "}
          <button type="button" onClick={() => setSentTo(null)} className={textLink}>
            try another email
          </button>
          .
        </p>
        <Link href="/signin" className={`self-start text-14 ${textLink}`}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-28 font-bold tracking-[-0.01em]">Reset your password</h1>
        <p className="text-16 text-muted text-pretty">
          Enter the email you sign in with and we&apos;ll send you a link to choose a new password.
        </p>
      </div>

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="forgot-email" className={label}>
            Email
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            disabled={loading}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? "forgot-email-error" : undefined}
            onChange={() => emailError && setEmailError(null)}
            className={field}
          />
          {emailError && (
            <p id="forgot-email-error" className="text-14 font-semibold text-bad">
              {emailError}
            </p>
          )}
        </div>

        {formError && <FormAlert>{formError}</FormAlert>}

        <button type="submit" disabled={loading} className={primaryButton}>
          {loading && <Spinner />}
          {loading ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <p className="text-center text-14 text-muted">
        Remembered it?{" "}
        <Link href="/signin" className={textLink}>
          Sign in
        </Link>
      </p>
    </div>
  );
}

// /reset-password: sets the new password, then sends the user to sign in.
export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("password") as HTMLInputElement;
    const password = input.value;
    setFormError(null);
    if (password.length < MIN_PASSWORD) {
      setPasswordError(`Use at least ${MIN_PASSWORD} characters`);
      input.focus();
      return;
    }
    setPasswordError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/password-reset/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data: { errors?: { password?: string } } = await res.json().catch(() => ({}));
      if (res.ok) {
        // The server already deleted this browser's old session cookie.
        router.replace("/signin?reset=done");
        return;
      }
      if (res.status === 410) setExpired(true);
      else if (data.errors?.password) setPasswordError(data.errors.password);
      else setFormError("Something went wrong. Try again.");
    } catch {
      setFormError("Something went wrong. Try again.");
    }
    setLoading(false);
  }

  if (expired) return <ResetLinkExpired />;

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-28 font-bold tracking-[-0.01em]">Choose a new password</h1>
        <p className="text-16 text-muted text-pretty">
          You&apos;ll be signed out on every other device once it&apos;s changed.
        </p>
      </div>

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reset-password" className={label}>
            New password
          </label>
          <div className="relative">
            <input
              id="reset-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              disabled={loading}
              required
              aria-invalid={passwordError ? true : undefined}
              aria-describedby="reset-password-hint"
              onChange={() => passwordError && setPasswordError(null)}
              className={`${field} pr-12`}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute top-1/2 right-1 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-sm text-muted hover:text-ink"
            >
              {showPassword ? (
                <EyeOff className="size-4" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Eye className="size-4" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
          <p
            id="reset-password-hint"
            className={passwordError ? "text-14 font-semibold text-bad" : "text-14 text-muted"}
          >
            {passwordError ?? `At least ${MIN_PASSWORD} characters`}
          </p>
        </div>

        {formError && <FormAlert>{formError}</FormAlert>}

        <button type="submit" disabled={loading} className={primaryButton}>
          {loading && <Spinner />}
          {loading ? "Saving..." : "Save new password"}
        </button>
      </form>
    </div>
  );
}

export function ResetLinkExpired() {
  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-28 font-bold tracking-[-0.01em]">That link has expired</h1>
        <p className="text-16 text-muted text-pretty">
          Reset links work once and only for 1 hour. Ask for a new one and use the newest email.
        </p>
      </div>
      <Link href="/forgot-password" className={primaryButton}>
        Send a new link
      </Link>
      <Link href="/signin" className={`self-center text-14 ${textLink}`}>
        Back to sign in
      </Link>
    </div>
  );
}
