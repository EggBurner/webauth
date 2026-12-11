import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, firstParam } from "@/components/AuthShell";
import { ResetLinkExpired, ResetPasswordForm } from "@/components/PasswordResetForms";
import { isResetTokenUsable } from "@/lib/auth/password-reset";

export const metadata: Metadata = {
  title: "Choose a new password: WebAuth",
  robots: { index: false },
  // The token is in this page's URL; don't send it to other sites as a Referer.
  referrer: "no-referrer",
};

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthShell
      headline="Find what's wrong with any website in a minute."
      subhead="Scored reports with ranked fixes, and a link you can send to your client."
      legalLead="By continuing"
    >
      <Suspense fallback={null}>
        <Reset searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

// Checks the token up front, so an old link says so before anyone types.
async function Reset({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const token = firstParam((await searchParams).token) ?? "";
  if (!(await isResetTokenUsable(token))) return <ResetLinkExpired />;
  return <ResetPasswordForm token={token} />;
}
