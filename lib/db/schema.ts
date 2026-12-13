import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { AdapterAccountType } from "@auth/core/adapters";

// ---------- Enums ----------

export const teamSizeEnum = pgEnum("team_size", ["solo", "2", "3-5", "6-20", "21-50", "50+"]);
export const subscriptionPlanEnum = pgEnum("subscription_plan", ["pro"]);
export const creditReasonEnum = pgEnum("credit_reason", [
  "purchase",
  "audit",
  "refund",
  "signup_bonus",
]);
export const auditStatusEnum = pgEnum("audit_status", ["queued", "running", "done", "failed"]);
export const checkKindEnum = pgEnum("check_kind", ["psi", "page", "links", "security"]);

// ---------- Users + Auth.js tables ----------
// Property names (id, name, email, emailVerified, image, userId, ...) must match what
// @auth/drizzle-adapter expects. Database column names can be snake_case.

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  name: text("name"),
  image: text("image"),
  // Null for Google-only accounts.
  passwordHash: text("password_hash"),
  emailVerified: timestamp("email_verified", { mode: "date", withTimezone: true }),
  // Incremented on password reset; JWTs carrying an older value are rejected.
  sessionVersion: integer("session_version").notNull().default(0),
  // Required at email sign-up; null only for Google users who haven't finished onboarding.
  companyName: text("company_name"),
  companyAddress: text("company_address"),
  teamSize: teamSizeEnum("team_size"),
  // Set when /onboarding is finished (plan chosen, plus company details for
  // Google users). Null sends the user to /onboarding.
  onboardedAt: timestamp("onboarded_at", { mode: "date", withTimezone: true }),
  createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] }), index("accounts_user_id_idx").on(t.userId)],
);

// Unused with JWT sessions, but the adapter accepts it and it keeps the option open.
export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date", withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

// ---------- Our own auth tokens ----------
// Only a SHA-256 hash of the token is stored. Single use (used_at set on use).

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }).notNull(), // 1 hour
    usedAt: timestamp("used_at", { mode: "date", withTimezone: true }),
  },
  (t) => [index("password_reset_tokens_user_id_idx").on(t.userId)],
);

export const emailVerificationTokens = pgTable(
  "email_verification_tokens",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }).notNull(), // 24 hours
    usedAt: timestamp("used_at", { mode: "date", withTimezone: true }),
  },
  (t) => [index("email_verification_tokens_user_id_idx").on(t.userId)],
);

// ---------- Rate limiting (no Redis) ----------
// Count rows for (kind, key) inside the window; /api/sweep deletes rows older than 1 day.

export const authAttemptKindEnum = pgEnum("auth_attempt_kind", [
  "signin_email",
  "signin_ip",
  "resend_verification",
  "password_reset",
  // Contact form messages, keyed by IP and by sender email (lib/contact.ts).
  "contact",
]);

export const authAttempts = pgTable(
  "auth_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: authAttemptKindEnum("kind").notNull(),
    key: text("key").notNull(), // email, IP or user id
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("auth_attempts_kind_key_created_at_idx").on(t.kind, t.key, t.createdAt)],
);

// ---------- Billing ----------

export const customers = pgTable("customers", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id").notNull().unique(),
});

export const subscriptions = pgTable(
  "subscriptions",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stripeSubId: text("stripe_sub_id").primaryKey(),
    // Stripe's status string: active, trialing, past_due, canceled, ...
    status: text("status").notNull(),
    plan: subscriptionPlanEnum("plan").notNull().default("pro"),
    currentPeriodEnd: timestamp("current_period_end", { mode: "date", withTimezone: true }).notNull(),
  },
  (t) => [index("subscriptions_user_id_idx").on(t.userId)],
);

// Balance = SUM(delta). Never store a mutable balance column.
export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    reason: creditReasonEnum("reason").notNull(),
    auditId: uuid("audit_id").references(() => audits.id, { onDelete: "set null" }),
    // Unique so a replayed Stripe webhook can never credit twice.
    stripeEventId: text("stripe_event_id").unique(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("credit_ledger_user_id_idx").on(t.userId),
    // One signup bonus per user, so granting it twice is a no-op (lib/credits.ts).
    uniqueIndex("credit_ledger_signup_bonus_idx").on(t.userId).where(sql`${t.reason} = 'signup_bonus'`),
    // One refund per audit, so the finalizer and /api/sweep can't both refund it.
    uniqueIndex("credit_ledger_refund_audit_idx").on(t.auditId).where(sql`${t.reason} = 'refund'`),
  ],
);

export const stripeEvents = pgTable("stripe_events", {
  id: text("id").primaryKey(), // Stripe event id
  type: text("type").notNull(),
  processedAt: timestamp("processed_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
});

// ---------- Audits ----------

// Pro white-label settings, one row per user, edited on /branding. Copied
// into audits.branding when an audit starts, so a sent report keeps the
// branding it was made with.
export const brandSettings = pgTable("brand_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  companyName: text("company_name"),
  // Public Vercel Blob URL; logos/<userId>/<uuid>.<ext>.
  logoUrl: text("logo_url"),
  // #rrggbb
  accentColor: text("accent_color"),
  // Drop the WebAuth header link and "Powered by" line from public reports.
  hideWebauth: boolean("hide_webauth").notNull().default(false),
  updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
});

export type AuditBranding = {
  logoUrl?: string;
  accentColor?: string;
  companyName?: string;
  hideWebauth?: boolean;
};

export const audits = pgTable(
  "audits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    domain: text("domain").notNull(),
    status: auditStatusEnum("status").notNull().default("queued"),
    score: integer("score"),
    publicSlug: text("public_slug").unique(),
    branding: jsonb("branding").$type<AuditBranding>(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Also serves the Pro hourly cap: count this user's audits in the last hour.
    index("audits_user_id_created_at_idx").on(t.userId, t.createdAt),
    // Used by the /api/sweep job to find stuck audits.
    index("audits_status_created_at_idx").on(t.status, t.createdAt),
  ],
);

export const auditChecks = pgTable(
  "audit_checks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    auditId: uuid("audit_id")
      .notNull()
      .references(() => audits.id, { onDelete: "cascade" }),
    kind: checkKindEnum("kind").notNull(),
    status: auditStatusEnum("status").notNull().default("queued"),
    result: jsonb("result"),
    durationMs: integer("duration_ms"),
    error: text("error"),
  },
  // One row per check kind per audit.
  (t) => [uniqueIndex("audit_checks_audit_id_kind_idx").on(t.auditId, t.kind)],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Audit = typeof audits.$inferSelect;
export type AuditCheck = typeof auditChecks.$inferSelect;
