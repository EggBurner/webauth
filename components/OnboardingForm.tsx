"use client";

import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { signOut } from "next-auth/react";
import { useState, type FormEvent } from "react";
import { FormAlert, Spinner, primaryButton, textLink } from "@/components/AuthControls";
import { CompanyFields, validateCompany, type CompanyField } from "@/components/CompanyFields";
import { FREE_AUDITS, PACKS, PRO, formatPrice, perAudit, type PlanId } from "@/lib/pricing";

// /onboarding: every new account picks a plan here. Google sign-ups also give
// their company details, which email sign-ups already gave on /signup.

type Errors = Partial<Record<CompanyField | "plan", string>>;

type PlanOption = { id: PlanId; name: string; price: string; unit: string; detail: string };

export function OnboardingForm({
  email,
  needsCompany,
  emailVerified,
  auditUrl,
}: {
  email: string;
  needsCompany: boolean;
  emailVerified: boolean;
  auditUrl?: string;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState<PlanId>("free");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const plans: PlanOption[] = [
    {
      id: "free",
      name: "Free",
      price: "$0",
      unit: "",
      detail: emailVerified
        ? `${FREE_AUDITS} audits to try it on your own site.`
        : `${FREE_AUDITS} audits once you verify your email.`,
    },
    ...PACKS.map((pack) => ({
      id: pack.id,
      name: `${pack.audits} audits`,
      price: formatPrice(pack.priceCents),
      unit: "one-time",
      detail: `${perAudit(pack)} per audit. Credits never expire.`,
    })),
    {
      id: PRO.id,
      name: "Pro",
      price: formatPrice(PRO.priceCents),
      unit: "/ month",
      detail: "Unlimited audits, white-label reports and PDF export.",
    },
  ];

  const clearError = (name: CompanyField) => () =>
    errors[name] &&
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setFormError(null);
    if (needsCompany) {
      const nextErrors = validateCompany(data);
      setErrors(nextErrors);
      const first = Object.keys(nextErrors)[0] as CompanyField | undefined;
      if (first) {
        const target = form.elements.namedItem(first);
        const input = target instanceof RadioNodeList ? target[0] : target;
        (input as HTMLInputElement | null)?.focus();
        return;
      }
    }

    const body: Record<string, string> = { plan };
    if (needsCompany) {
      body.companyName = String(data.get("companyName")).trim();
      body.companyAddress = String(data.get("companyAddress")).trim();
      body.teamSize = String(data.get("teamSize"));
    }

    setLoading(true);
    try {
      const query = auditUrl ? `?url=${encodeURIComponent(auditUrl)}` : "";
      const response = await fetch(`/api/onboarding${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json().catch(() => ({}))) as {
        next?: string;
        errors?: Errors;
      };
      if (!response.ok || !result.next) {
        if (response.status === 401) {
          router.replace("/signin");
          return;
        }
        if (result.errors && Object.keys(result.errors).length > 0) setErrors(result.errors);
        else setFormError("Something went wrong. Try again.");
        setLoading(false);
        return;
      }
      // Reading the session rewrites the JWT cookie with onboarded: true, so
      // the proxy lets the next page through instead of sending them back here.
      await fetch("/api/auth/session", { cache: "no-store" });
      // Paid plans answer with a Stripe Checkout URL, which is another site.
      if (/^https?:\/\//.test(result.next)) {
        window.location.assign(result.next);
        return;
      }
      router.replace(result.next);
      router.refresh();
    } catch {
      setFormError("Something went wrong. Try again.");
      setLoading(false);
    }
  }

  const submitLabel = plan === "free" ? `Start with ${FREE_AUDITS} free audits` : "Continue to payment";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-28 font-bold tracking-[-0.01em]">
          {needsCompany ? "Set up your account" : "Choose how to start"}
        </h1>
        <p className="text-16 text-muted text-pretty">
          Signed in as <span className="font-semibold text-ink">{email}</span>.{" "}
          <button
            type="button"
            onClick={() => signOut({ redirectTo: "/" })}
            className={`text-16 ${textLink}`}
          >
            Not you?
          </button>
        </p>
      </div>

      {/* Email sign-ups land here straight from /signup. The link can wait:
          picking a plan doesn't need it. A new link can be sent from the dashboard. */}
      {!emailVerified && (
        <div role="status" className="flex items-start gap-3 rounded-sm border border-line bg-wash p-4">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-accent-deep" strokeWidth={2} aria-hidden="true" />
          <p className="text-14 text-ink text-pretty">
            <span className="font-semibold">Check your email.</span> We sent a verification link to{" "}
            <span className="font-semibold">{email}</span>. Open it to get your {FREE_AUDITS} free audits.
          </p>
        </div>
      )}

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8">
        {needsCompany && (
          <section aria-labelledby="onboarding-company" className="flex flex-col gap-5">
            <h2 id="onboarding-company" className="text-20 font-semibold">
              Your company
            </h2>
            <CompanyFields
              idPrefix="onboarding"
              errors={errors}
              disabled={loading}
              onFieldChange={clearError}
            />
          </section>
        )}

        <fieldset disabled={loading} className="flex flex-col gap-3">
          <legend className="mb-1 flex w-full flex-col gap-1">
            <span className="text-20 font-semibold">Plan</span>
            <span className="text-14 text-muted">You can change this later from billing.</span>
          </legend>

          <div className="flex flex-col divide-y divide-line rounded-sm border border-line">
            {plans.map((option) => {
              const checked = plan === option.id;
              return (
                <label
                  key={option.id}
                  className={`relative flex min-h-16 cursor-pointer items-center gap-4 px-4 py-3 transition-colors duration-150 ease-out first:rounded-t-sm last:rounded-b-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-deep ${checked ? "bg-accent-soft" : "hover:bg-wash"}`}
                >
                  <input
                    type="radio"
                    name="plan"
                    value={option.id}
                    checked={checked}
                    onChange={() => setPlan(option.id)}
                    className="size-4 shrink-0 accent-[var(--color-accent-deep)]"
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={`text-16 font-semibold ${checked ? "text-accent-soft-ink" : "text-ink"}`}
                    >
                      {option.name}
                    </span>
                    <span className="text-14 text-muted">{option.detail}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end">
                    <span className="font-mono text-20 font-semibold tabular-nums">
                      {option.price}
                    </span>
                    {option.unit && <span className="text-14 text-muted">{option.unit}</span>}
                  </span>
                </label>
              );
            })}
          </div>
          {errors.plan && <p className="text-14 font-semibold text-bad">{errors.plan}</p>}
        </fieldset>

        {formError && <FormAlert>{formError}</FormAlert>}

        <button type="submit" disabled={loading} className={primaryButton}>
          {loading && <Spinner />}
          {loading ? "Saving..." : submitLabel}
        </button>
      </form>
    </div>
  );
}
