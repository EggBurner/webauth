"use client";

import Link from "next/link";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent, type InputHTMLAttributes } from "react";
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
import { FREE_AUDITS } from "@/lib/pricing";

// Layout only: no auth backend is wired yet. Submitting validates the
// fields, shows the loading state, then the "check your email" step.
//
// The real call must answer the same way whether or not the email already
// has an account (docs/WebAuth-Architecture.md, section 6): the server emails
// existing users a "you already have an account" note instead of saying so
// here, so the form can't be used to find out who has signed up.

const MIN_PASSWORD = 8;
const RESEND_COOLDOWN = 30; // seconds

// Non-overlapping bands; `value` is what gets stored.
const TEAM_SIZES = [
  { value: "solo", label: "Just me" },
  { value: "2", label: "2" },
  { value: "3-5", label: "3-5" },
  { value: "6-20", label: "6-20" },
  { value: "21-50", label: "21-50" },
  { value: "50+", label: "50+" },
] as const;

type FieldName = "companyName" | "companyAddress" | "teamSize" | "email" | "password";
type Errors = Partial<Record<FieldName, string>>;

// Checked in page order so focus lands on the first problem.
function validate(data: FormData): Errors {
  const text = (name: FieldName) => String(data.get(name) ?? "").trim();
  const errors: Errors = {};
  if (!text("companyName")) errors.companyName = "Enter your company name";
  if (!text("companyAddress")) errors.companyAddress = "Enter your company address";
  if (!text("teamSize")) errors.teamSize = "Choose your team size";
  if (!EMAIL.test(text("email"))) errors.email = "Enter a valid email address";
  if (String(data.get("password") ?? "").length < MIN_PASSWORD) {
    errors.password = `Use at least ${MIN_PASSWORD} characters`;
  }
  return errors;
}

export function SignUpForm({ auditUrl }: { auditUrl?: string }) {
  const [step, setStep] = useState<"form" | "sent">("form");
  const [email, setEmail] = useState("");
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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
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

    // TODO: replace with the real sign-up call (Auth.js Credentials + a
    // POST that creates the user and company and sends the verification
    // email). Send companyName, companyAddress, teamSize, email, password.
    setEmail(String(data.get("email")).trim());
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setStep("sent");
    }, 1200);
  }

  if (step === "sent") {
    return <CheckEmail email={email} onChangeEmail={() => setStep("form")} />;
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-28 font-bold tracking-[-0.01em]">Create your account</h1>
        <p className="text-16 text-muted">
          Get {FREE_AUDITS} free audits. No card required.
        </p>
      </div>

      <button type="button" disabled={loading} className={secondaryButton}>
        <GoogleIcon />
        Continue with Google
      </button>

      <Divider />

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {auditUrl && <input type="hidden" name="url" value={auditUrl} />}

        <TextField
          name="companyName"
          label="Company name"
          autoComplete="organization"
          maxLength={200}
          placeholder="Acme Studio"
          error={errors.companyName}
          disabled={loading}
          onChange={clearError("companyName")}
        />

        <TextField
          name="companyAddress"
          label="Company address"
          autoComplete="street-address"
          maxLength={200}
          placeholder="Street, city, country"
          error={errors.companyAddress}
          disabled={loading}
          onChange={clearError("companyAddress")}
        />

        <fieldset
          disabled={loading}
          aria-describedby={errors.teamSize ? "signup-teamSize-error" : undefined}
          className="flex flex-col gap-1.5"
        >
          <legend className={`${label} mb-1.5`}>Team size</legend>
          <div className="grid grid-cols-3 gap-2">
            {TEAM_SIZES.map((size) => (
              <label key={size.value} className="relative">
                <input
                  type="radio"
                  name="teamSize"
                  value={size.value}
                  required
                  onChange={clearError("teamSize")}
                  className="peer sr-only"
                />
                <span
                  className={`flex h-12 cursor-pointer items-center justify-center rounded-sm border bg-paper px-2 text-16 text-ink transition-colors duration-150 ease-out hover:border-muted peer-checked:border-2 peer-checked:border-accent-deep peer-checked:bg-accent-soft peer-checked:font-semibold peer-checked:text-accent-soft-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-deep peer-disabled:cursor-not-allowed peer-disabled:bg-wash peer-disabled:text-muted ${errors.teamSize ? "border-bad" : "border-line"}`}
                >
                  {size.label}
                </span>
              </label>
            ))}
          </div>
          {errors.teamSize && (
            <p id="signup-teamSize-error" className="text-14 font-semibold text-bad">
              {errors.teamSize}
            </p>
          )}
        </fieldset>

        <TextField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          defaultValue={email}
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

function TextField({
  name,
  label: text,
  error,
  ...input
}: {
  name: FieldName;
  label: string;
  error?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id" | "className">) {
  const id = `signup-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={label}>
        {text}
      </label>
      <input
        id={id}
        name={name}
        type="text"
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={field}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} className="text-14 font-semibold text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

function CheckEmail({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function resend() {
    // TODO: call the rate-limited "resend verification email" endpoint.
    setResending(true);
    window.setTimeout(() => {
      setResending(false);
      setResent(true);
      setCooldown(RESEND_COOLDOWN);
    }, 800);
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <MailCheck className="size-10 text-accent-deep" strokeWidth={1.75} aria-hidden="true" />

      <div className="flex flex-col gap-1.5">
        <h1 className="text-28 font-bold tracking-[-0.01em]">Check your email</h1>
        <p className="text-16 text-muted text-pretty">
          We sent a link to <span className="font-semibold text-ink">{email}</span>. Open it
          to verify your address and unlock your {FREE_AUDITS} free audits.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0 || resending}
          className={secondaryButton}
        >
          {resending && <Spinner />}
          {cooldown > 0 ? `Resend link in ${cooldown}s` : "Resend link"}
        </button>
        <p role="status" className="min-h-5 text-center text-14 text-muted">
          {resent && !resending ? "Sent again. It can take a minute to arrive." : ""}
        </p>
      </div>

      <p className="text-center text-14 text-muted">
        Wrong email?{" "}
        <button type="button" onClick={onChangeEmail} className={textLink}>
          Use a different one
        </button>
      </p>
    </div>
  );
}
