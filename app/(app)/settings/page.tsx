import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PasswordForm, ProfileForm, SetPasswordButton, SignOutEverywhere } from "@/components/app/SettingsForms";
import { textLink } from "@/components/AuthControls";
import { SESSION_ENDED } from "@/lib/auth/session-cookie";
import { getAccount } from "@/lib/dashboard";
import { getAccountSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Settings: WebAuth",
  robots: { index: false },
};

const card = "flex flex-col gap-4 rounded-sm border border-line p-4 sm:p-6";
const sectionTitle = "text-20 font-bold text-ink";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

// Account settings: name and company details, sign-in methods, password,
// and ending sessions. Billing and branding have their own pages.
export default function SettingsPage() {
  return (
    <main className="flex w-full max-w-[1120px] flex-1 flex-col gap-6 px-5 py-6 lg:gap-8 lg:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-28 font-bold tracking-[-0.01em] text-ink">Settings</h1>
        <p className="text-16 text-muted">Your profile, company details and sign-in.</p>
      </div>

      <Suspense fallback={<div aria-busy="true" className="h-[560px] rounded-sm border border-line bg-wash" />}>
        <Settings />
      </Suspense>
    </main>
  );
}

async function Settings() {
  const account = await getAccount();
  const settings = await getAccountSettings(account.id);
  if (!settings) redirect(SESSION_ENDED);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
      <section aria-labelledby="profile-title" className={`${card} lg:col-span-7`}>
        <div className="flex flex-col gap-1">
          <h2 id="profile-title" className={sectionTitle}>
            Profile and company
          </h2>
          <p className="text-14 text-muted">
            The name on white-label reports is set on{" "}
            <Link href="/branding" className={textLink}>
              Branding
            </Link>
            .
          </p>
        </div>
        <ProfileForm initial={settings} />
      </section>

      <div className="flex flex-col gap-6 lg:col-span-5 lg:gap-8">
        <section aria-labelledby="signin-title" className={card}>
          <h2 id="signin-title" className={sectionTitle}>
            Sign-in
          </h2>
          <dl className="flex flex-col gap-3 text-14">
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted">Email</dt>
              <dd className="flex flex-wrap items-center gap-2 break-all text-16 text-ink">
                {settings.email}
                <span
                  className={`rounded-sm border border-line px-2 py-0.5 text-14 font-semibold ${settings.emailVerified ? "text-good" : "text-warn"}`}
                >
                  {settings.emailVerified ? "Verified" : "Not verified"}
                </span>
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted">Sign-in methods</dt>
              <dd className="text-16 text-ink">
                {[settings.hasPassword && "Password", settings.hasGoogle && "Google"].filter(Boolean).join(" and ") ||
                  "None"}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted">Member since</dt>
              <dd className="text-16 text-ink">{date(settings.createdAt)}</dd>
            </div>
          </dl>
          {!settings.emailVerified && (
            <p className="text-14 text-muted">
              Verify your email from the link we sent; you can resend it from the{" "}
              <Link href="/dashboard" className={textLink}>
                dashboard
              </Link>
              .
            </p>
          )}
        </section>

        <section aria-labelledby="password-title" className={card}>
          <h2 id="password-title" className={sectionTitle}>
            {settings.hasPassword ? "Change password" : "Set a password"}
          </h2>
          {settings.hasPassword ? (
            <PasswordForm email={settings.email} />
          ) : (
            <SetPasswordButton email={settings.email} />
          )}
        </section>

        <section aria-labelledby="sessions-title" className={card}>
          <div className="flex flex-col gap-1">
            <h2 id="sessions-title" className={sectionTitle}>
              Sessions
            </h2>
            <p className="text-14 text-muted">
              Lost a device or signed in somewhere public? End every session, including this one.
            </p>
          </div>
          <SignOutEverywhere />
        </section>
      </div>
    </div>
  );
}
