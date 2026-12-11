import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";
import { AFTER_SIGN_IN, ONBOARDING, SIGNED_OUT_ONLY, isSignedInOnly } from "@/lib/auth/routes";

// Next 16's proxy (formerly middleware) runs before every matched page.
// It only reads the JWT cookie, via the database-free authConfig, so it is a
// fast first check: pages and API routes must still check the session
// themselves before reading or changing data.

const { auth } = NextAuth(authConfig);

const FROM_EMAIL_LINKS = ["/verify-email", "/forgot-password", "/reset-password"];

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;
  const to = (path: string) => NextResponse.redirect(new URL(path, req.nextUrl));

  if (!user) {
    // Onboarding needs an account to save the company details to.
    if (pathname === ONBOARDING || isSignedInOnly(pathname)) return to("/signin");
    return;
  }

  // Signed in but onboarding isn't finished: send them there first.
  // ?url= from the landing page is kept, so the first audit can still start after.
  if (!user.onboarded) {
    // Links from emails are shown as is, so opening one mid-onboarding still works.
    if (pathname !== ONBOARDING && !FROM_EMAIL_LINKS.includes(pathname)) return to(ONBOARDING + search);
    return;
  }

  // Already signed in and onboarded: no reason to see these pages.
  if (pathname === ONBOARDING || SIGNED_OUT_ONLY.includes(pathname)) {
    // Keep ?url= from the landing page so the first audit can still start.
    return to(AFTER_SIGN_IN + search);
  }
});

export const config = {
  // Every page, but not API routes, Next.js assets or files with an extension
  // (icons, images, robots.txt, ...).
  matcher: ["/((?!api/|_next/|.*\\.[\\w]+$).*)"],
};
