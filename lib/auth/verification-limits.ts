// Shared by the server checks and the "Resend link" countdowns, so the
// button never offers a resend the server will refuse.

// Wait between two verification emails to the same account.
export const RESEND_COOLDOWN_SECONDS = 60;

// Resends per account per rolling hour (docs/WebAuth-Architecture.md, section 7).
// The email sent at sign-up doesn't count.
export const RESEND_MAX_PER_HOUR = 3;

export const VERIFICATION_TTL_HOURS = 24;

// Answer of POST /api/auth/verify-email/resend.
export type ResendResult =
  | { ok: true; retryAfter: number }
  | { ok: false; error: "verified" | "rate_limited" | "send_failed" | "signed_out"; retryAfter?: number };
