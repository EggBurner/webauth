import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { ForgotPasswordForm } from "@/components/PasswordResetForms";

export const metadata: Metadata = {
  title: "Reset your password: WebAuth",
  description: "Get a link to choose a new WebAuth password.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      headline="Find what's wrong with any website in a minute."
      subhead="Scored reports with ranked fixes, and a link you can send to your client."
      legalLead="By continuing"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
