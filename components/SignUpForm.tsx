"use client";

import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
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
import { CompanyFields, TextField, validateCompany } from "@/components/CompanyFields";
import { AFTER_SIGN_IN, ONBOARDING } from "@/lib/auth/routes";
import { FREE_AUDITS } from "@/lib/pricing";

// Submitting posts to /api/auth/signup, signs in with the same credentials,
// then goes to /onboarding, which says the verification link was sent and
// asks for a plan on the same page.
//
// Nothing here differs whether or not the email already had an account
// (docs/WebAuth-Architecture.md, section 7): the server emails existing users
// a "you already have an account" note instead. If the sign-in fails, the
// proxy sends /onboarding on to /signin, so no error is shown here either.

const MIN_PASSWORD = 8;

type FieldName = "companyName" | "companyAddress" | "teamSize" | "email" | "password";
type Errors = Partial<Record<FieldName, string>>;

// Checked in page order so focus lands on the first problem.
function validate(data: FormData): Errors {
  const errors: Errors = validateCompany(data);
  if (!EMAIL.test(String(data.get("email") ?? "").trim())) errors.email = "Enter a valid email address";
  if (String(data.get("password") ?? "").length < MIN_PASSWORD) {
    errors.password = `Use at least ${MIN_PASSWORD} characters`;
  }
  return errors;
}

export function SignUpForm({ auditUrl }: { auditUrl?: string }) {
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const clearError = (name: FieldName) => () =>
    errors[name] &&
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });

  function signInWithGoogle() {
    setFormError(null);
    setLoading(true);
    void signIn("google", { redirectTo: withAuditUrl(AFTER_SIGN_IN, auditUrl) });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setFormError(null);
    const nextErrors = validate(data);
    setErrors(nextErrors);
    const first = Object.keys(nextErrors)[0] as FieldName | undefined;
    if (first) {
      const target = form.elements.namedItem(first);
      // A radio group comes back as a list: focus its first option.
      const input = target instanceof RadioNodeList ? target[0] : target;
      (input as HTMLInputElement | null)?.focus();
      return;
    }

    const values = {
      companyName: String(data.get("companyName")).trim(),
      companyAddress: String(data.get("companyAddress")).trim(),
      teamSize: String(data.get("teamSize")),
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
    };
    setLoading(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { errors?: Errors };
        if (body.errors && Object.keys(body.errors).length > 0) setErrors(body.errors);
        else setFormError("Something went wrong. Try again.");
        setLoading(false);
        return;
      }
      // Sets the session cookie when the account is new. The result is
      // ignored on purpose (see the note at the top of this file).
      await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      }).catch(() => undefined);
      // A full page load, so the proxy sees the new session cookie.
      // The button keeps its spinner until the page changes.
      window.location.assign(withAuditUrl(ONBOARDING, auditUrl));
    } catch {
      setFormError("Something went wrong. Try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-28 font-bold tracking-[-0.01em]">Create your account</h1>
        <p className="text-16 text-muted">
          Get {FREE_AUDITS} free audits. No card required.
        </p>
      </div>

      <button type="button" disabled={loading} onClick={signInWithGoogle} className={secondaryButton}>
        <GoogleIcon />
        Continue with Google
      </button>

      <Divider />

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {auditUrl && <input type="hidden" name="url" value={auditUrl} />}

        <CompanyFields
          idPrefix="signup"
          errors={errors}
          disabled={loading}
          onFieldChange={clearError}
        />

        <TextField
          id="signup-email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          error={errors.email}
          disabled={loading}
          onChange={clearError("email")}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-password" className={label}>
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              disabled={loading}
              required
              aria-invalid={errors.password ? true : undefined}
              aria-describedby="signup-password-hint"
              onChange={clearError("password")}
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
            id="signup-password-hint"
            className={
              errors.password ? "text-14 font-semibold text-bad" : "text-14 text-muted"
            }
          >
            {errors.password ?? `At least ${MIN_PASSWORD} characters`}
          </p>
        </div>

        {formError && <FormAlert>{formError}</FormAlert>}

        <button type="submit" disabled={loading} className={primaryButton}>
          {loading && <Spinner />}
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="text-center text-14 text-muted">
        Already have an account?{" "}
        <Link href={withAuditUrl("/signin", auditUrl)} className={textLink}>
          Sign in
        </Link>
      </p>
    </div>
  );
}
