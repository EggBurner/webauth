import type { Metadata } from "next";
import { AuthShell, firstParam } from "@/components/AuthShell";
import { SignInForm } from "@/components/SignInForm";
import { FREE_AUDITS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Sign in: WebAuth",
  description: "Sign in to your WebAuth account.",
};

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const auditUrl = firstParam((await searchParams).url);

  return (
    <AuthShell
      headline="Find what's wrong with any website in a minute."
      subhead={`Scored reports with ranked fixes. ${FREE_AUDITS} free audits when you sign up.`}
      legalLead="By continuing"
    >
      <SignInForm auditUrl={auditUrl} />
    </AuthShell>
  );
}
