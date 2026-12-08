import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, firstParam } from "@/components/AuthShell";
import { SignUpForm } from "@/components/SignUpForm";
import { FREE_AUDITS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Sign up: WebAuth",
  description: `Create a WebAuth account and get ${FREE_AUDITS} free website audits.`,
};

export default function SignUpPage({ searchParams }: PageProps<"/signup">) {
  return (
    <AuthShell
      headline={`Audit your first ${FREE_AUDITS} sites free.`}
      subhead="Scored reports with ranked fixes and a link you can send to your client. No card needed."
      legalLead="By creating an account"
    >
      {/* Only the form reads ?url=, so the rest of the page stays prerendered.
          The fallback is the same form without the URL, so nothing shifts. */}
      <Suspense fallback={<SignUpForm />}>
        <SignUpFormWithUrl searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function SignUpFormWithUrl({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const auditUrl = firstParam((await searchParams).url);
  return <SignUpForm auditUrl={auditUrl} />;
}
