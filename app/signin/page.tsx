import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, firstParam } from "@/components/AuthShell";
import { SignInForm } from "@/components/SignInForm";
import { FREE_AUDITS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Sign in: WebAuth",
  description: "Sign in to your WebAuth account.",
};

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <AuthShell
      headline="Find what's wrong with any website in a minute."
      subhead={`Scored reports with ranked fixes. ${FREE_AUDITS} free audits when you sign up.`}
      legalLead="By continuing"
    >
      {/* Only the form reads ?url= and ?error=, so the rest of the page stays prerendered.
          The fallback is the same form without the URL, so nothing shifts. */}
      <Suspense fallback={<SignInForm />}>
        <SignInFormWithUrl searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function SignInFormWithUrl({ searchParams }: Pick<PageProps<"/signin">, "searchParams">) {
  const params = await searchParams;
  return (
    <SignInForm
      auditUrl={firstParam(params.url)}
      oauthError={firstParam(params.error)}
      passwordReset={firstParam(params.reset) === "done"}
      signedOutEverywhere={firstParam(params.signedout) === "everywhere"}
    />
  );
}
