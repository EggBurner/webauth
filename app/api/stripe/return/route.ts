import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { fulfillCheckoutSession } from "@/lib/billing";
import { appUrl } from "@/lib/stripe";

// GET /api/stripe/return?session_id=cs_...: Checkout's success_url.
// Fulfills the session straight away (the webhook does the same, and both are
// safe to repeat), so credits are there when the page loads, then redirects
// to where the purchase started.

export async function GET(request: Request) {
  const origin = appUrl(request);
  const sessionId = new URL(request.url).searchParams.get("session_id");
  const go = (path: string, status: string, plan?: string | null) => {
    const url = new URL(path, origin);
    url.searchParams.set("checkout", status);
    if (plan) url.searchParams.set("plan", plan);
    return NextResponse.redirect(url, 303);
  };

  const session = await auth();
  if (!session?.user?.id || !sessionId?.startsWith("cs_")) return go("/billing", "pending");

  try {
    const result = await fulfillCheckoutSession(sessionId);
    // Someone else's session id: don't reveal anything about it.
    if (result.userId !== session.user.id) return go("/billing", "pending");
    return go(result.returnTo, result.paid ? "success" : "pending", result.plan);
  } catch (err) {
    // The webhook will still fulfill it.
    console.error("stripe return:", err);
    return go("/billing", "pending");
  }
}
