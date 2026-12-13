"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ImageUp, Trash2 } from "lucide-react";
import { FormAlert, Spinner, field, label } from "@/components/AuthControls";
import { accentButton } from "@/components/app/BillingButtons";
import { BrandMark } from "@/components/report/Report";
import { brandStyle, normalizeHex } from "@/lib/brand-colors";
// Type-only: erased at build time, so the server-only module isn't bundled.
import type { BrandSettings } from "@/lib/branding";

// /branding form: logo, agency name, accent color and the "Made with WebAuth"
// toggle, with a preview of a report header in those settings. Saves to
// POST /api/branding, which checks everything again.

const MAX_LOGO_BYTES = 1024 * 1024;
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const DEFAULT_ACCENT = "#e65bc4"; // --color-accent in app/globals.css

type Field = "companyName" | "accentColor" | "logo";
type Errors = Partial<Record<Field, string>>;

export function BrandingForm({ initial }: { initial: BrandSettings }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);

  const [companyName, setCompanyName] = useState(initial.companyName ?? "");
  const [color, setColor] = useState(initial.accentColor ?? "");
  const [hideWebauth, setHideWebauth] = useState(initial.hideWebauth);
  const [savedLogo, setSavedLogo] = useState(initial.logoUrl);
  // A picked file and its object URL for the preview.
  const [newLogo, setNewLogo] = useState<{ file: File; url: string } | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);

  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Release each preview URL once it's replaced or the page closes.
  useEffect(() => {
    if (!newLogo) return;
    return () => URL.revokeObjectURL(newLogo.url);
  }, [newLogo]);

  const logoUrl = newLogo?.url ?? (removeLogo ? null : savedLogo);
  const accent = normalizeHex(color);

  function touched() {
    setSaved(false);
    setFormError(null);
  }

  function clear(name: Field) {
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  function pickLogo(file: File | undefined) {
    touched();
    clear("logo");
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) {
      setErrors((e) => ({ ...e, logo: "Use a PNG, JPEG or WebP image." }));
    } else if (file.size > MAX_LOGO_BYTES) {
      setErrors((e) => ({ ...e, logo: "Logo must be 1 MB or smaller." }));
    } else {
      setNewLogo({ file, url: URL.createObjectURL(file) });
      setRemoveLogo(false);
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  function dropLogo() {
    touched();
    clear("logo");
    setNewLogo(null);
    setRemoveLogo(true);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSaved(false);

    const nextErrors: Errors = {};
    if (color.trim() && !accent) nextErrors.accentColor = "Enter a hex color, like #1f6feb.";
    if (errors.logo) nextErrors.logo = errors.logo;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const data = new FormData();
    data.set("companyName", companyName);
    data.set("accentColor", accent ?? "");
    if (hideWebauth) data.set("hideWebauth", "on");
    if (newLogo) data.set("logo", newLogo.file);
    else if (removeLogo) data.set("removeLogo", "1");

    setSaving(true);
    try {
      const res = await fetch("/api/branding", { method: "POST", body: data });
      const body: { settings?: BrandSettings; errors?: Errors; error?: string } = await res.json().catch(() => ({}));
      if (res.ok && body.settings) {
        setSavedLogo(body.settings.logoUrl);
        setNewLogo(null);
        setRemoveLogo(false);
        setColor(body.settings.accentColor ?? "");
        setSaved(true);
        router.refresh();
      } else if (body.errors) {
        setErrors(body.errors);
      } else {
        setFormError(body.error ?? "Couldn't save. Try again.");
      }
    } catch {
      setFormError("We couldn't reach WebAuth. Check your connection and try again.");
    }
    setSaving(false);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 lg:col-span-6">
        {formError && <FormAlert>{formError}</FormAlert>}

        {/* Logo */}
        <div className="flex flex-col gap-1.5">
          <span id="logo-label" className={label}>
            Logo
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-16 w-40 items-center justify-center rounded-sm border border-line bg-paper p-2">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="Your logo" className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="text-14 text-muted">No logo</span>
              )}
            </div>
            <label
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-sm border border-line bg-paper px-4 text-14 font-semibold text-ink transition-colors duration-150 ease-out hover:bg-wash has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-deep"
            >
              <ImageUp className="size-4" strokeWidth={2} aria-hidden="true" />
              {logoUrl ? "Replace" : "Upload"}
              <input
                ref={fileInput}
                type="file"
                accept={LOGO_TYPES.join(",")}
                aria-labelledby="logo-label"
                aria-describedby={errors.logo ? "logo-error logo-hint" : "logo-hint"}
                className="sr-only"
                onChange={(e) => pickLogo(e.target.files?.[0])}
              />
            </label>
            {logoUrl && (
              <button
                type="button"
                onClick={dropLogo}
                className="inline-flex h-11 items-center gap-2 rounded-sm px-3 text-14 text-muted hover:bg-wash hover:text-ink"
              >
                <Trash2 className="size-4" strokeWidth={2} aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
          <p id="logo-hint" className="text-14 text-muted">
            PNG, JPEG or WebP, up to 1 MB. A wide logo on a transparent background looks best.
          </p>
          {errors.logo && (
            <p id="logo-error" className="text-14 font-semibold text-bad">
              {errors.logo}
            </p>
          )}
        </div>

        {/* Agency name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="brand-companyName" className={label}>
            Agency name
          </label>
          <input
            id="brand-companyName"
            type="text"
            maxLength={100}
            autoComplete="organization"
            placeholder="Acme Studio"
            value={companyName}
            onChange={(e) => {
              touched();
              clear("companyName");
              setCompanyName(e.target.value);
            }}
            aria-invalid={errors.companyName ? true : undefined}
            aria-describedby={errors.companyName ? "brand-companyName-error" : "brand-companyName-hint"}
            className={field}
          />
          <p id="brand-companyName-hint" className="text-14 text-muted">
            Shown on the report, and used as the logo&apos;s description for screen readers.
          </p>
          {errors.companyName && (
            <p id="brand-companyName-error" className="text-14 font-semibold text-bad">
              {errors.companyName}
            </p>
          )}
        </div>

        {/* Accent color */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="brand-accentColor" className={label}>
            Accent color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Pick accent color"
              value={accent ?? DEFAULT_ACCENT}
              onChange={(e) => {
                touched();
                clear("accentColor");
                setColor(e.target.value);
              }}
              className="h-12 w-14 shrink-0 cursor-pointer rounded-sm border border-line bg-paper p-1"
            />
            <input
              id="brand-accentColor"
              type="text"
              inputMode="text"
              spellCheck={false}
              maxLength={7}
              placeholder="#1f6feb"
              value={color}
              onChange={(e) => {
                touched();
                clear("accentColor");
                setColor(e.target.value);
              }}
              aria-invalid={errors.accentColor ? true : undefined}
              aria-describedby={errors.accentColor ? "brand-accentColor-error" : "brand-accentColor-hint"}
              className={`${field} font-mono`}
            />
          </div>
          <p id="brand-accentColor-hint" className="text-14 text-muted">
            Used for the line under your logo and for links. We darken it where needed so text stays readable.
            Leave empty to keep the WebAuth color.
          </p>
          {errors.accentColor && (
            <p id="brand-accentColor-error" className="text-14 font-semibold text-bad">
              {errors.accentColor}
            </p>
          )}
        </div>

        {/* Made with WebAuth */}
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={hideWebauth}
            onChange={(e) => {
              touched();
              setHideWebauth(e.target.checked);
            }}
            className="mt-1 size-4 shrink-0 accent-[var(--color-accent-deep)]"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-16 text-ink">Hide &ldquo;Made with WebAuth&rdquo;</span>
            <span className="text-14 text-muted">Removes the small WebAuth credit at the bottom of shared reports.</span>
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving} className={accentButton}>
            {saving && <Spinner />}
            {saving ? "Saving" : "Save branding"}
          </button>
          <p aria-live="polite" className="text-14 text-muted">
            {saved && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-good">
                <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />
                Saved. New audits will use it.
              </span>
            )}
          </p>
        </div>
      </form>

      {/* Preview */}
      <section aria-labelledby="preview-title" className="flex flex-col gap-3 lg:col-span-6">
        <h2 id="preview-title" className="text-14 font-semibold text-muted">
          Preview of a shared report
        </h2>
        <div
          style={brandStyle(accent)}
          aria-hidden="true"
          className="flex flex-col gap-4 rounded-sm border border-line bg-paper p-4 sm:p-6"
        >
          {logoUrl || companyName.trim() ? (
            <div className="flex items-center justify-between gap-4 border-b-4 border-accent pb-4">
              <BrandMark companyName={companyName.trim()} logoUrl={logoUrl} />
              {logoUrl && companyName.trim() && (
                <span className="hidden text-14 text-muted sm:inline">Prepared by {companyName.trim()}</span>
              )}
            </div>
          ) : (
            <p className="border-b border-line pb-4 text-14 text-muted">
              Add a logo or agency name to replace the WebAuth header.
            </p>
          )}
          <div className="flex flex-col gap-1">
            <span className="text-14 text-muted">Website audit</span>
            <span className="font-mono text-20 font-semibold text-ink">example.com</span>
          </div>
          <span className="text-14 font-semibold text-accent-deep underline">https://example.com</span>
          {(logoUrl || companyName.trim()) && !hideWebauth && (
            <p className="border-t border-line pt-3 text-14 text-muted">
              Made with <span className="font-semibold text-ink">WebAuth</span>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
