// Stripe subscription statuses that still give Pro access. past_due keeps
// access while Stripe retries the card.
export const ACTIVE_STATUSES = ["active", "trialing", "past_due"];

// Pro limits (architecture doc, section 7, plus the monthly fair-use cap
// shown on /pricing).
export const PRO_HOURLY_CAP = 10;

export function startOfMonth(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}
