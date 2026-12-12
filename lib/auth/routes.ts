// Where people land after signing in.
export const AFTER_SIGN_IN = "/dashboard";

export const ONBOARDING = "/onboarding";

// Signed-in users who open these are sent on to AFTER_SIGN_IN. "/" is here so
// every logo link (header, footer, report page) takes them to their dashboard.
export const SIGNED_OUT_ONLY = ["/", "/signin", "/signup"];

// App pages: signed-out users who open these are sent to /signin.
export const SIGNED_IN_ONLY = ["/dashboard", "/audits", "/billing", "/branding", "/settings"];

export function isSignedInOnly(pathname: string) {
  return SIGNED_IN_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
