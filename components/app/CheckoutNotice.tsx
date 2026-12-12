import { CircleCheck, Clock, Info } from "lucide-react";
import { PACKS, PRO } from "@/lib/pricing";

// The message shown after Stripe Checkout sends the user back
// (?checkout=success|pending|canceled|error&plan=...).
export function CheckoutNotice({ status, plan }: { status?: string; plan?: string }) {
  const pack = PACKS.find((p) => p.id === plan);

  const notice =
    status === "success"
      ? {
          icon: CircleCheck,
          tone: "text-good",
          text:
            plan === PRO.id
              ? "You're on Pro. Audits are included from now on."
              : pack
                ? `Payment received. ${pack.audits} audits were added to your balance.`
                : "Payment received.",
        }
      : status === "pending"
        ? {
            icon: Clock,
            tone: "text-warn",
            text: "Your payment is still processing. Your audits will show up in a minute; refresh the page to check.",
          }
        : status === "canceled"
          ? { icon: Info, tone: "text-muted", text: "Checkout was canceled. You weren't charged." }
          : status === "error"
            ? { icon: Info, tone: "text-bad", text: "We couldn't open checkout. You can buy from this page instead." }
            : null;

  if (!notice) return null;
  const Icon = notice.icon;
  return (
    <div role="status" className="flex items-start gap-2.5 rounded-sm border border-line bg-wash px-4 py-3 text-14 text-ink">
      <Icon className={`mt-0.5 size-4 shrink-0 ${notice.tone}`} strokeWidth={2} aria-hidden="true" />
      <p className="font-semibold">{notice.text}</p>
    </div>
  );
}
