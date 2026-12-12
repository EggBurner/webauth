import type Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { stripeEvents } from "@/lib/db/schema";
import { fulfillCheckoutSession, syncSubscription } from "@/lib/billing";
import { stripe } from "@/lib/stripe";

// POST /api/stripe/webhook
//
// 1. Verify the signature against the raw body (request.text(), not .json()).
// 2. Skip events already in stripe_events.
// 3. Handle the event. Every handler is safe to repeat (lib/billing.ts).
// 4. Record the event id. It is written after handling, not before, so an
//    event whose handler crashed isn't marked done: Stripe retries it.
//
// Local: stripe listen --forward-to localhost:3000/api/stripe/webhook
// Events to send: checkout.session.completed, checkout.session.async_payment_succeeded,
// customer.subscription.created/updated/deleted, invoice.paid, invoice.payment_failed.

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return Response.json({ error: "unauthorized" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  const [seen] = await db
    .select({ id: stripeEvents.id })
    .from(stripeEvents)
    .where(eq(stripeEvents.id, event.id))
    .limit(1);
  if (seen) return Response.json({ received: true, duplicate: true });

  try {
    await handle(event);
  } catch (err) {
    console.error(`stripe webhook: ${event.type} ${event.id} failed`, err);
    return Response.json({ error: "Handler failed" }, { status: 500 });
  }

  await db.insert(stripeEvents).values({ id: event.id, type: event.type }).onConflictDoNothing();
  return Response.json({ received: true });
}

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await fulfillCheckoutSession(event.data.object);
      return;

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object.id);
      return;

    // Renewals move current_period_end; failed payments turn it past_due.
    case "invoice.paid":
    case "invoice.payment_failed": {
      const sub = event.data.object.parent?.subscription_details?.subscription;
      if (sub) await syncSubscription(typeof sub === "string" ? sub : sub.id);
      return;
    }
  }
}
