import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutButton } from "@/components/app/BillingButtons";
import { BrandingForm } from "@/components/app/BrandingForm";
import { getBrandSettings } from "@/lib/branding";
import { getAccount } from "@/lib/dashboard";
import { PRO, formatPrice } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Branding: WebAuth",
  robots: { index: false },
};

// Pro white-label settings: the agency's logo, name and color on the
// reports they send. Applies to audits started after saving.
export default function BrandingPage() {
  return (
    <main className="flex w-full max-w-[1120px] flex-1 flex-col gap-6 px-5 py-6 lg:gap-8 lg:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-28 font-bold tracking-[-0.01em] text-ink">Branding</h1>
        <p className="max-w-[70ch] text-16 text-muted">
          Put your logo and color on the reports you send. Applies to audits you run after saving; reports already sent
          keep the branding they had.
        </p>
      </div>

      <Suspense fallback={<div aria-busy="true" className="h-[420px] rounded-sm border border-line bg-wash" />}>
        <Branding />
      </Suspense>
    </main>
  );
}

async function Branding() {
  const account = await getAccount();

  if (!account.pro) {
    return (
      <section aria-labelledby="pro" className="flex flex-col gap-4 rounded-sm border border-line p-4 sm:p-6">
        <div className="flex flex-col gap-1">
          <h2 id="pro" className="text-20 font-bold text-ink">
            White-label reports are part of Pro
          </h2>
          <p className="max-w-[60ch] text-16 text-muted">
            Send prospects a report with your agency&apos;s logo and color instead of ours. Pro is{" "}
            {formatPrice(PRO.priceCents)} a month and includes up to {PRO.fairUseCap} audits.
          </p>
        </div>
        <div className="self-start">
          <CheckoutButton plan={PRO.id} returnTo="/branding">
            Upgrade to Pro
          </CheckoutButton>
        </div>
      </section>
    );
  }

  const settings = await getBrandSettings(account.id);
  return <BrandingForm initial={settings} />;
}
