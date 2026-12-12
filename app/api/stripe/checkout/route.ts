import { auth } from "@/auth";
import { BillingRefused, createCheckout, isPaidPlan } from "@/lib/billing";
import { appUrl } from "@/lib/stripe";

// POST /api/stripe/checkout: start a Stripe-hosted Checkout.
// Body: { plan: "pack5" | "pack25" | "pro", returnTo?: "/dashboard?url=..." }
// Answers { url } for the browser to open.

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Your session ended. Sign in again." }, { status: 401 });

  let body: { plan?: unknown; returnTo?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!isPaidPlan(body.plan)) return Response.json({ error: "Choose a plan." }, { status: 400 });

  try {
    const url = await createCheckout({
      userId,
      plan: body.plan,
      origin: appUrl(request),
      returnTo: typeof body.returnTo === "string" ? body.returnTo : undefined,
    });
    return Response.json({ url });
  } catch (err) {
    if (err instanceof BillingRefused) return Response.json({ error: err.message }, { status: 409 });
    console.error("stripe checkout:", err);
    return Response.json({ error: "We couldn't open checkout. Try again." }, { status: 502 });
  }
}
