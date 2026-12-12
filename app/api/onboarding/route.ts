import { and, eq, isNull } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { AFTER_SIGN_IN } from "@/lib/auth/routes";
import { grantSignupBonus } from "@/lib/credits";
import { BillingRefused, createCheckout, isPaidPlan } from "@/lib/billing";
import { appUrl } from "@/lib/stripe";
import { parseCompany, parsePlan, type FieldErrors } from "@/lib/auth/validation";

// POST /api/onboarding: finishes onboarding for the signed-in user.
// Body: { plan, companyName?, companyAddress?, teamSize? }
//
// Every user picks a plan. Company details are only read when the account has
// none yet (Google sign-ups); email sign-ups gave them on /signup, and the
// server decides which case applies, not the form.
//
// Answers { next } with where the browser should go. The form then fetches
// /api/auth/session, which rewrites the JWT cookie with onboarded: true, so
// the proxy stops sending the user back here.

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "Sign in first." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const [user] = await db
    .select({
      companyName: users.companyName,
      onboardedAt: users.onboardedAt,
      emailVerified: users.emailVerified,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const plan = parsePlan(body);
  const needsCompany = user.companyName === null;
  const company = needsCompany ? parseCompany(body) : null;

  const errors: FieldErrors = {
    ...(company && !company.ok ? company.errors : {}),
    ...(!plan.ok ? plan.errors : {}),
  };
  if (!plan.ok || (company && !company.ok)) {
    return Response.json({ errors }, { status: 400 });
  }

  // Finishing twice (a double click, a second tab) is harmless: the first
  // write wins and the second changes nothing.
  if (!user.onboardedAt) {
    await db
      .update(users)
      .set({ onboardedAt: new Date(), ...(company?.ok ? company.data : {}) })
      .where(and(eq(users.id, userId), isNull(users.onboardedAt)));
  }

  // Backstop for the grant in auth.ts linkAccount: every verified account
  // leaves onboarding with its free audits. Unverified email sign-ups get
  // them when they open the verification link.
  if (user.emailVerified) await grantSignupBonus(userId);

  const url = new URL(request.url).searchParams.get("url");
  const next = url ? `${AFTER_SIGN_IN}?url=${encodeURIComponent(url)}` : AFTER_SIGN_IN;

  // Paid plans go on to Stripe Checkout, which comes back to `next`. If the
  // user leaves Checkout they are simply on the free plan, which is why
  // onboarding is marked finished before paying.
  if (isPaidPlan(plan.data)) {
    try {
      const checkoutUrl = await createCheckout({ userId, plan: plan.data, origin: appUrl(request), returnTo: next });
      return Response.json({ next: checkoutUrl, plan: plan.data });
    } catch (err) {
      if (!(err instanceof BillingRefused)) console.error("onboarding checkout:", err);
      return Response.json({ next: "/billing?checkout=error", plan: plan.data });
    }
  }
  return Response.json({ next, plan: plan.data });
}
