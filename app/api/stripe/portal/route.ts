import { auth } from "@/auth";
import { getCustomerId } from "@/lib/billing";
import { appUrl, stripe } from "@/lib/stripe";

// POST /api/stripe/portal: open the Stripe billing portal (cancel Pro, change
// card, download invoices). Answers { url }.
// Uses the portal configuration in STRIPE_PORTAL_CONFIG (bpc_...) when set,
// otherwise the account's default one (Settings > Billing > Customer portal).

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Your session ended. Sign in again." }, { status: 401 });

  const customer = await getCustomerId(userId);
  if (!customer) return Response.json({ error: "You haven't bought anything yet." }, { status: 404 });

  try {
    const portal = await stripe().billingPortal.sessions.create({
      customer,
      configuration: process.env.STRIPE_PORTAL_CONFIG || undefined,
      return_url: `${appUrl(request)}/billing`,
    });
    return Response.json({ url: portal.url });
  } catch (err) {
    console.error("stripe portal:", err);
    return Response.json({ error: "We couldn't open billing. Try again." }, { status: 502 });
  }
}
