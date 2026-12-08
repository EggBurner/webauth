/*
  Plan prices shown on the site. Each paid plan maps to a Stripe Price whose
  id lives in the env var named here (see .env.example). Keep the amounts in
  step with the Stripe dashboard.
*/

export const FREE_AUDITS = 2;

export type Pack = {
  id: "pack5" | "pack25";
  audits: number;
  priceCents: number;
  stripePriceEnv: string;
};

export const PACKS: Pack[] = [
  { id: "pack5", audits: 5, priceCents: 500, stripePriceEnv: "STRIPE_PRICE_PACK5" },
  { id: "pack25", audits: 25, priceCents: 2000, stripePriceEnv: "STRIPE_PRICE_PACK25" },
];

export const PRO = {
  id: "pro" as const,
  priceCents: 2200,
  fairUseCap: 200, // audits per month
  stripePriceEnv: "STRIPE_PRICE_PRO",
};

// The choices on /onboarding. Paid ones go to Stripe Checkout once billing exists.
export const PLAN_IDS = ["free", ...PACKS.map((p) => p.id), PRO.id] as const;
export type PlanId = "free" | Pack["id"] | typeof PRO.id;

export function formatPrice(cents: number): string {
  return cents % 100 === 0
    ? `$${cents / 100}`
    : `$${(cents / 100).toFixed(2)}`;
}

export function perAudit(pack: Pack): string {
  return `$${(pack.priceCents / pack.audits / 100).toFixed(2)}`;
}

/* Audits per month at which Pro costs less than the cheapest credit. */
export function proBreakEven(): number {
  const cheapest = Math.min(...PACKS.map((p) => p.priceCents / p.audits));
  return Math.floor(PRO.priceCents / cheapest) + 1;
}
