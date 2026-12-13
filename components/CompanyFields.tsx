"use client";

import type { InputHTMLAttributes } from "react";
import { field, label } from "@/components/AuthControls";

// Company name, address and team size: asked on /signup, and on /onboarding
// for Google sign-ups, who skip the sign-up form. /settings passes `defaults`
// to fill them with the saved values.

// Non-overlapping bands; `value` is what gets stored.
const TEAM_SIZES = [
  { value: "solo", label: "Just me" },
  { value: "2", label: "2" },
  { value: "3-5", label: "3-5" },
  { value: "6-20", label: "6-20" },
  { value: "21-50", label: "21-50" },
  { value: "50+", label: "50+" },
] as const;

export type CompanyField = "companyName" | "companyAddress" | "teamSize";

// Checked in page order so focus lands on the first problem.
export function validateCompany(data: FormData): Partial<Record<CompanyField, string>> {
  const text = (name: CompanyField) => String(data.get(name) ?? "").trim();
  const errors: Partial<Record<CompanyField, string>> = {};
  if (!text("companyName")) errors.companyName = "Enter your company name";
  if (!text("companyAddress")) errors.companyAddress = "Enter your company address";
  if (!text("teamSize")) errors.teamSize = "Choose your team size";
  return errors;
}

export function CompanyFields({
  idPrefix,
  errors,
  disabled,
  onFieldChange,
  defaults,
}: {
  idPrefix: string;
  defaults?: { companyName?: string | null; companyAddress?: string | null; teamSize?: string | null };
  errors: Partial<Record<CompanyField, string>>;
  disabled: boolean;
  onFieldChange: (name: CompanyField) => () => void;
}) {
  return (
    <>
      <TextField
        id={`${idPrefix}-companyName`}
        name="companyName"
        label="Company name"
        autoComplete="organization"
        maxLength={200}
        placeholder="Acme Studio"
        defaultValue={defaults?.companyName ?? undefined}
        error={errors.companyName}
        disabled={disabled}
        onChange={onFieldChange("companyName")}
      />

      <TextField
        id={`${idPrefix}-companyAddress`}
        name="companyAddress"
        label="Company address"
        autoComplete="street-address"
        maxLength={200}
        placeholder="Street, city, country"
        defaultValue={defaults?.companyAddress ?? undefined}
        error={errors.companyAddress}
        disabled={disabled}
        onChange={onFieldChange("companyAddress")}
      />

      <fieldset
        disabled={disabled}
        aria-describedby={errors.teamSize ? `${idPrefix}-teamSize-error` : undefined}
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
                defaultChecked={defaults?.teamSize === size.value}
                required
                onChange={onFieldChange("teamSize")}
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
          <p id={`${idPrefix}-teamSize-error`} className="text-14 font-semibold text-bad">
            {errors.teamSize}
          </p>
        )}
      </fieldset>
    </>
  );
}

export function TextField({
  id,
  label: text,
  error,
  ...input
}: {
  id: string;
  label: string;
  error?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className">) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={label}>
        {text}
      </label>
      <input
        id={id}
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
