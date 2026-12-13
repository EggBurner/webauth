"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { FormAlert, Spinner } from "@/components/AuthControls";
import { CompanyFields, TextField, validateCompany, type CompanyField } from "@/components/CompanyFields";
import { accentButton, outlineButton } from "@/components/app/BillingButtons";
// Type-only: erased at build time, so the server-only module isn't bundled.
import type { AccountSettings } from "@/lib/settings";

// The forms on /settings. Each posts to its own /api/settings route, which
// checks everything again.

const MIN_PASSWORD = 8; // lib/auth/password.ts
const NETWORK_ERROR = "We couldn't reach WebAuth. Check your connection and try again.";

type Errors<F extends string> = Partial<Record<F, string>>;

function useFieldErrors<F extends string>() {
  const [errors, setErrors] = useState<Errors<F>>({});
  const clear = (name: F) => () =>
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  return { errors, setErrors, clear };
}

function Saved({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-good">
      <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />
      {children}
    </span>
  );
}

// ---------- Name and company ----------

type ProfileField = CompanyField | "name";

export function ProfileForm({ initial }: { initial: AccountSettings }) {
  const router = useRouter();
  const { errors, setErrors, clear } = useFieldErrors<ProfileField>();
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const onChange = (name: ProfileField) => {
    const clearField = clear(name);
    return () => {
      clearField();
      setSaved(false);
    };
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSaved(false);

    const data = new FormData(event.currentTarget);
    const nextErrors: Errors<ProfileField> = validateCompany(data);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const first = Object.keys(nextErrors)[0];
      event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      const body: { errors?: Errors<ProfileField>; error?: string } = await res.json().catch(() => ({}));
      if (res.ok) {
        setSaved(true);
        // The sidebar shows the name.
        router.refresh();
      } else if (body.errors) setErrors(body.errors);
      else setFormError(body.error ?? "Couldn't save. Try again.");
    } catch {
      setFormError(NETWORK_ERROR);
    }
    setSaving(false);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {formError && <FormAlert>{formError}</FormAlert>}

      <TextField
        id="settings-name"
        name="name"
        label="Your name"
        autoComplete="name"
        maxLength={100}
        required={false}
        placeholder="Optional"
        defaultValue={initial.name ?? undefined}
        error={errors.name}
        disabled={saving}
        onChange={onChange("name")}
      />

      <CompanyFields
        idPrefix="settings"
        errors={errors}
        disabled={saving}
        onFieldChange={onChange}
        defaults={initial}
      />

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={accentButton}>
          {saving && <Spinner />}
          {saving ? "Saving" : "Save changes"}
        </button>
        <p aria-live="polite" className="text-14">
          {saved && <Saved>Saved</Saved>}
        </p>
      </div>
    </form>
  );
}

// ---------- Password ----------

type PasswordField = "currentPassword" | "newPassword";

export function PasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const { errors, setErrors, clear } = useFieldErrors<PasswordField>();
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const data = new FormData(event.currentTarget);
    const currentPassword = String(data.get("currentPassword") ?? "");
    const newPassword = String(data.get("newPassword") ?? "");
    const nextErrors: Errors<PasswordField> = {};
    if (!currentPassword) nextErrors.currentPassword = "Enter your current password";
    if (newPassword.length < MIN_PASSWORD) nextErrors.newPassword = `Use at least ${MIN_PASSWORD} characters`;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const res = await fetch("/api/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body: { next?: string; errors?: Errors<PasswordField>; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (res.ok && body.next) {
        // Every session ended with the change, this one included.
        router.replace(body.next);
        return;
      }
      if (body.errors) setErrors(body.errors);
      else setFormError(body.error ?? "Couldn't change the password. Try again.");
    } catch {
      setFormError(NETWORK_ERROR);
    }
    setSaving(false);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {formError && <FormAlert>{formError}</FormAlert>}
      {/* Lets password managers file the new password under the right account. */}
      <input type="text" name="username" autoComplete="username" value={email} hidden readOnly />
      <TextField
        id="settings-currentPassword"
        name="currentPassword"
        type="password"
        label="Current password"
        autoComplete="current-password"
        maxLength={256}
        error={errors.currentPassword}
        disabled={saving}
        onChange={clear("currentPassword")}
      />
      <TextField
        id="settings-newPassword"
        name="newPassword"
        type="password"
        label="New password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        maxLength={256}
        error={errors.newPassword}
        disabled={saving}
        onChange={clear("newPassword")}
      />
      <p className="text-14 text-muted">
        At least {MIN_PASSWORD} characters. You&apos;ll be signed out everywhere and sign in again with the new one.
      </p>
      <button type="submit" disabled={saving} className={`${outlineButton} self-start`}>
        {saving && <Spinner />}
        {saving ? "Changing" : "Change password"}
      </button>
    </form>
  );
}

// Google-only accounts: the emailed reset link proves they own the address,
// and the password then works alongside Google sign-in.
export function SetPasswordButton({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) return setState("sent");
      const body: { error?: string } = await res.json().catch(() => ({}));
      setError(body.error ?? "Couldn't send the link. Try again.");
    } catch {
      setError(NETWORK_ERROR);
    }
    setState("idle");
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-14 text-muted">
        You sign in with Google. To also sign in with a password, we&apos;ll email a link to set one.
      </p>
      {error && <FormAlert>{error}</FormAlert>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={send} disabled={state !== "idle"} className={`${outlineButton} self-start`}>
          {state === "sending" && <Spinner />}
          {state === "sending" ? "Sending" : "Email me a link"}
        </button>
        <p aria-live="polite" className="text-14">
          {state === "sent" && <Saved>{`Sent to ${email}`}</Saved>}
        </p>
      </div>
    </div>
  );
}

// ---------- Sessions ----------

export function SignOutEverywhere() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/settings/sign-out-everywhere", { method: "POST" });
      const body: { next?: string; error?: string } = await res.json().catch(() => ({}));
      if (res.ok && body.next) {
        router.replace(body.next);
        return;
      }
      setError(body.error ?? "Couldn't sign out. Try again.");
    } catch {
      setError(NETWORK_ERROR);
    }
    setPending(false);
  }

  if (!confirming)
    return (
      <button type="button" onClick={() => setConfirming(true)} className={`${outlineButton} self-start`}>
        Sign out everywhere
      </button>
    );

  return (
    <div className="flex flex-col gap-3">
      {error && <FormAlert>{error}</FormAlert>}
      <p className="text-14 font-semibold text-ink">Sign out on every device, including this one?</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={signOut}
          disabled={pending}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-bad px-5 text-16 font-semibold text-paper transition-opacity duration-150 ease-out hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending && <Spinner />}
          {pending ? "Signing out" : "Yes, sign out everywhere"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={pending}
          className="inline-flex h-12 items-center rounded-sm px-4 text-16 text-muted hover:bg-wash hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
