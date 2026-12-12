import "server-only";
import type Stripe from "stripe";
import { and, eq, gt, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { creditLedger, customers, subscriptions, users } from "@/lib/db/schema";
import { ACTIVE_STATUSES } from "@/lib/entitlements";
import { PACKS, PRO, type Pack } from "@/lib/pricing";
import { priceId, stripe } from "@/lib/stripe";

// Billing with Stripe-hosted Checkout.
//
// Fulfillment runs from two places, and both are safe to repeat:
// - the webhook (POST /api/stripe/webhook), the source of truth;
// - the success redirect (GET /api/stripe/return), so credits are there the
//   moment the user lands back on the site even if the webhook is slow.
// A pack purchase is one ledger row keyed by the Checkout Session id (unique),
// and a subscription is always re-read from Stripe and upserted, so the order
// events arrive in doesn't matter.

export type PaidPlan = Pack["id"] | typeof PRO.id;

export function isPaidPlan(value: unknown): value is PaidPlan {
  return value === PRO.id || PACKS.some((p) => p.id === value);
}

export async function hasActivePro(userId: string): Promise<boolean> {
  const [sub] = await db
    .select({ id: subscriptions.stripeSubId })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        inArray(subscriptions.status, ACTIVE_STATUSES),
        gt(subscriptions.currentPeriodEnd, new Date()),
      ),
    )
    .limit(1);
  return Boolean(sub);
}

export async function getCustomerId(userId: string): Promise<string | null> {
  const [row] = await db
    .select({ id: customers.stripeCustomerId })
    .from(customers)
    .where(eq(customers.userId, userId))
    .limit(1);
  return row?.id ?? null;
}

// One Stripe Customer per user. The idempotency key stops a double click from
// creating two; the insert ignores a row another request already wrote.
async function getOrCreateCustomer(userId: string): Promise<string> {
  const existing = await getCustomerId(userId);
  if (existing) return existing;

  const [user] = await db
    .select({ email: users.email, name: users.name, companyName: users.companyName })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) throw new Error(`No user ${userId}`);

  const customer = await stripe().customers.create(
    { email: user.email, name: user.companyName ?? user.name ?? undefined, metadata: { userId } },
    { idempotencyKey: `customer-${userId}` },
  );
  await db.insert(customers).values({ userId, stripeCustomerId: customer.id }).onConflictDoNothing();
  return (await getCustomerId(userId)) ?? customer.id;
}

// Only same-site paths, so the redirect after Checkout can't be pointed elsewhere.
export function safeReturnPath(value: unknown, fallback = "/billing"): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : fallback;
}

function withParams(path: string, params: Record<string, string>): string {
  const url = new URL(path, "http://x");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return url.pathname + url.search;
}

export class BillingRefused extends Error {}

// Creates a hosted Checkout Session and answers its URL.
// returnTo is where the user lands afterwards (with ?checkout=success|canceled).
export async function createCheckout(opts: {
  userId: string;
  plan: PaidPlan;
  origin: string;
  returnTo?: string;
}): Promise<string> {
  const { userId, plan, origin } = opts;
  const returnTo = safeReturnPath(opts.returnTo);

  // Pro already covers audits, and a second subscription would bill twice.
  if (await hasActivePro(userId)) {
    throw new BillingRefused(
      plan === PRO.id ? "You're already on Pro." : "Pro already includes your audits, so there's no need to buy credits.",
    );
  }

  const customer = await getOrCreateCustomer(userId);
  const metadata = { userId, plan, returnTo };
  const pack = PACKS.find((p) => p.id === plan);

  const session = await stripe().checkout.sessions.create({
    mode: pack ? "payment" : "subscription",
    customer,
    client_reference_id: userId,
    line_items: [{ price: priceId(pack ? pack.stripePriceEnv : PRO.stripePriceEnv), quantity: 1 }],
    metadata,
    // Pack receipts show up as invoices in the billing portal.
    ...(pack ? { invoice_creation: { enabled: true } } : { subscription_data: { metadata } }),
    success_url: `${origin}/api/stripe/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: origin + withParams(returnTo, { checkout: "canceled" }),
  });
  if (!session.url) throw new Error("Stripe returned a Checkout Session without a URL.");
  return session.url;
}

// Grants what a completed Checkout Session paid for. Safe to call any number
// of times. Answers where the user should land.
export async function fulfillCheckoutSession(
  sessionOrId: string | Stripe.Checkout.Session,
): Promise<{ userId: string | null; returnTo: string; plan: string | null; paid: boolean }> {
  const session =
    typeof sessionOrId === "string" ? await stripe().checkout.sessions.retrieve(sessionOrId) : sessionOrId;

  const userId = session.metadata?.userId ?? session.client_reference_id ?? null;
  const plan = session.metadata?.plan ?? null;
  const returnTo = safeReturnPath(session.metadata?.returnTo);
  const paid = session.status === "complete" && session.payment_status !== "unpaid";
  if (!userId || !paid) return { userId, returnTo, plan, paid: false };

  if (session.mode === "payment") {
    const pack = PACKS.find((p) => p.id === plan);
    if (!pack) throw new Error(`Checkout Session ${session.id} has unknown plan ${plan}`);
    await db
      .insert(creditLedger)
      // stripe_event_id holds the Checkout Session id: unique, so one credit per payment.
      .values({ userId, delta: pack.audits, reason: "purchase", stripeEventId: session.id })
      .onConflictDoNothing({ target: creditLedger.stripeEventId });
  } else if (session.mode === "subscription" && session.subscription) {
    const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
    await syncSubscription(subId);
  }
  return { userId, returnTo, plan, paid: true };
}

// Copies a subscription's current state from Stripe into our table.
export async function syncSubscription(subId: string): Promise<void> {
  const sub = await stripe().subscriptions.retrieve(subId);
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  const [owner] = await db
    .select({ userId: customers.userId })
    .from(customers)
    .where(eq(customers.stripeCustomerId, customerId))
    .limit(1);
  const userId = owner?.userId ?? sub.metadata?.userId;
  if (!userId) throw new Error(`Subscription ${sub.id} has no matching user`);

  // Since API version 2025-03-31 the billing period lives on each item.
  const periodEnd = Math.max(...sub.items.data.map((item) => item.current_period_end), 0);
  const values = { status: sub.status, currentPeriodEnd: new Date(periodEnd * 1000) };

  await db
    .insert(subscriptions)
    .values({ userId, stripeSubId: sub.id, plan: "pro", ...values })
    .onConflictDoUpdate({ target: subscriptions.stripeSubId, set: values });
}
