import type { Metadata } from "next";
import { AuthShell, firstParam } from "@/components/AuthShell";
import { SignUpForm } from "@/components/SignUpForm";
import { FREE_AUDITS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Sign up: WebAuth",
  description: `Create a WebAuth account and get ${FREE_AUDITS} free website audits.`,
};

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const auditUrl = firstParam((await searchParams).url);

  return (
    <AuthShell
      headline={`Audit your first ${FREE_AUDITS} sites free.`}
      subhead="Scored reports with ranked fixes and a link you can send to your client. No card needed."
      legalLead="By creating an account"
    >
      <SignUpForm auditUrl={auditUrl} />
    </AuthShell>
  );
}
