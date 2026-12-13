import "server-only";
import Stripe from "stripe";

// Created on first use, not at import, so `next build` doesn't need the key.
let client: Stripe | null = null;

export function stripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set. Add your test-mode secret key to .env.local.");
    client = new Stripe(key);
  }
  return client;
}

// The Stripe Price id for a plan, from the env var named in lib/pricing.ts.
export function priceId(envName: string): string {
  // Forgive whitespace and quotes pasted into the Vercel dashboard.
  const id = process.env[envName]?.trim().replace(/^["']|["']$/g, "");
  if (!id?.startsWith("price_")) {
    // Price ids aren't secret; the prefix says what was pasted instead
    // (prod_ is the Product id, which sits next to the price in Stripe).
    const got = id ? `"${id.slice(0, 5)}..."` : "nothing";
    throw new Error(`${envName} must be a Stripe Price id (price_...), got ${got}. See .env.example.`);
  }
  return id;
}

export function appUrl(request: Request): string {
  return (process.env.APP_URL ?? new URL(request.url).origin).replace(/\/$/, "");
}
