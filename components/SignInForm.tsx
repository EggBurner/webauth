"use client";

import Link from "next/link";
import { CircleCheck, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";
import {
  Divider,
  EMAIL,
  FormAlert,
  GoogleIcon,
  Spinner,
  field,
  label,
  primaryButton,
  secondaryButton,
  textLink,
} from "@/components/AuthControls";
import { withAuditUrl } from "@/components/AuthShell";
import { AFTER_SIGN_IN } from "@/lib/auth/routes";

const WRONG_CREDENTIALS = "Incorrect email or password.";
const RATE_LIMITED = "Too many attempts, try again later.";

// `oauthError` is the ?error= Auth.js adds when Google sign-in fails and it
// sends the user back here. `passwordReset` is set after /reset-password.
export function SignInForm({
  auditUrl,
  oauthError,
  passwordReset = false,
  signedOutEverywhere = false,
}: {
  auditUrl?: string;
  oauthError?: string;
  passwordReset?: boolean;
  // Set after "Sign out everywhere" on /settings.
  signedOutEverywhere?: boolean;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(
    oauthError ? "Google sign-in didn't work. Try again." : null,
  );
  const [loading, setLoading] = useState(false);
  const destination = withAuditUrl(AFTER_SIGN_IN, auditUrl);

  function signInWithGoogle() {
    setFormError(null);
    setLoading(true);
    void signIn("google", { redirectTo: destination });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim();
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;

    setFormError(null);
    if (!EMAIL.test(email)) {
      setEmailError("Enter a valid email address");
      (form.elements.namedItem("email") as HTMLInputElement).focus();
      return;
    }
    setEmailError(null);
    if (!password) {
      setFormError("Enter your password.");
      return;
    }

    setLoading(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        setFormError(result.code === "rate_limited" ? RATE_LIMITED : WRONG_CREDENTIALS);
        setLoading(false);
        return;
      }
      // The proxy sends users without company details to /onboarding from here.
      router.replace(destination);
      router.refresh();
    } catch {
      setFormError("Something went wrong. Try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-28 font-bold tracking-[-0.01em]">Welcome back</h1>
        <p className="text-16 text-muted">Sign in to your WebAuth account.</p>
      </div>

      {passwordReset && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-sm border border-line bg-wash p-3 text-14 font-semibold text-good"
        >
          <CircleCheck className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          Password changed. Sign in with the new one.
        </div>
      )}
      {signedOutEverywhere && !passwordReset && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-sm border border-line bg-wash p-3 text-14 font-semibold text-good"
        >
          <CircleCheck className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          Signed out on every device. Sign in again to continue.
        </div>
      )}

      <button type="button" disabled={loading} onClick={signInWithGoogle} className={secondaryButton}>
        <GoogleIcon />
        Continue with Google
      </button>

      <Divider />

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {auditUrl && <input type="hidden" name="url" value={auditUrl} />}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="signin-email" className={label}>
            Email
          </label>
          <input
            id="signin-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            disabled={loading}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? "signin-email-error" : undefined}
            onChange={() => emailError && setEmailError(null)}
            className={field}
          />
          {emailError && (
            <p id="signin-email-error" className="text-14 font-semibold text-bad">
              {emailError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="signin-password" className={label}>
              Password
            </label>
            <Link
              href="/forgot-password"
              className={`text-14 ${textLink}`}
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="signin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              disabled={loading}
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
        </div>

        {formError && <FormAlert>{formError}</FormAlert>}

        <button type="submit" disabled={loading} className={primaryButton}>
          {loading && <Spinner />}
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="text-center text-14 text-muted">
        Don&apos;t have an account?{" "}
        <Link href={withAuditUrl("/signup", auditUrl)} className={textLink}>
          Sign up
        </Link>
      </p>
    </div>
  );
}
