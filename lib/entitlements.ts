// Stripe subscription statuses that still give Pro access. past_due keeps
// access while Stripe retries the card.
export const ACTIVE_STATUSES = ["active", "trialing", "past_due"];

// Start of the window for Pro's monthly fair-use cap (PRO.fairUseCap).
export function startOfMonth(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}
