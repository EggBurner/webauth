# WebAuth: Website Audit Tool Architecture (Project 2)

Goal: a real SaaS (auth + Stripe credits + subscription + webhooks) that doubles as a cold-outreach weapon. Free-tier hosting only, no separate backend server.

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend + API | Next.js (App Router), TypeScript, Tailwind | Your main skill, deploys free on Vercel |
| Go checks | Go serverless functions in `/api/*.go` (Vercel Go runtime) | Shows Go skill, no extra hosting |
| DB | Neon Postgres + Drizzle ORM | Free tier, serverless-friendly |
| Auth | Auth.js: Google provider + Credentials provider (email + password), JWT sessions | Free, familiar sign-in for users who don't use Google |
| Payments | Stripe Checkout + Billing Portal + webhooks | The skill you want to show |
| Email | Brevo SMTP via Nodemailer | Password reset links, email verification + report emails. Free tier (~300/day), verify a single sender address, no domain needed, keeps your own domains' reputation untouched |
| Rate limit | Postgres queries (no extra service) | Credits already cap free and pack users; Pro gets an hourly cap counted on `audits`; sign-in and email limits use a small `auth_attempts` table |
| PDF | `@react-pdf/renderer` in a Node route | Works on serverless |
| Lighthouse data | Google PageSpeed Insights API (free key) | No need to run Chrome yourself |
| Scheduler | cron-job.org -> `/api/sweep` every minute | Free cron, Vercel Hobby cron is daily only |

## 2. System diagram

```
Browser
  |  1. POST /api/audits {url}
  v
Next.js route handler (Vercel)
  - auth, URL validation, SSRF guard, rate limit
  - transaction: check plan/credits, insert audit(status=queued), write ledger -1
  - respond {auditId}
  - after(): fan out to 4 check functions (internal secret header)
        |
        +--> /api/checks/psi.go     -> PageSpeed Insights API (perf, a11y, SEO, best practices)
        +--> /api/checks/page.go    -> fetch HTML, parse meta/OG/h1/alt/canonical/robots/sitemap
        +--> /api/checks/links.go   -> crawl up to 50 links, HEAD with goroutines, find 4xx/5xx
        +--> /api/checks/security.go-> TLS, HSTS, CSP, X-Frame-Options, redirects
              each answers JSON {scores, findings, data}; the route handler stores it
              as an audit_checks row (result jsonb, duration_ms). Go never holds DB credentials.
  v
Neon Postgres
  ^
  | 2. GET /api/audits/:id (client polls every 2s) until all checks done
  | 3. Finalizer computes weighted score, sets status=done, creates public_slug
Browser renders /r/[slug] (public report, OG image, optional PDF)

Stripe  --webhook-->  POST /api/stripe/webhook
  - verify signature on raw body
  - skip if stripe_events(id) exists; handle; then insert stripe_events(id)
    (written after handling so a crashed handler is retried; every handler is idempotent)
  - checkout.session.completed (payment)      => credit_ledger +N (keyed by Checkout Session id)
  - checkout.session.completed (subscription) => subscriptions upsert
  - customer.subscription.created/updated/deleted, invoice.paid/payment_failed
                                              => re-read the subscription from Stripe, upsert
Checkout success_url = GET /api/stripe/return: fulfills the same session at once
  (same idempotent code), then redirects back to where the purchase started.

cron-job.org --every 1 min--> /api/sweep
  - audits stuck in 'running' > 2 min => mark failed + refund 1 credit
```

Why split into separate check functions: a PageSpeed call alone can take 15-40s, and free serverless functions have short time limits. Four small parallel invocations stay safe and the report fills in progressively.

## 3. Data model

```
users              id, email unique, name, image, password_hash null, email_verified null,
                   session_version int default 0, company_name null, company_address null,
                   team_size('solo'|'2'|'3-5'|'6-20'|'21-50'|'50+') null,
                   onboarded_at null, created_at                                      (Auth.js tables alongside)
                   -- password_hash is null for Google-only accounts
                   -- company fields are required at email sign-up; null only for Google
                      accounts that haven't finished onboarding (see 5 and 7)
                   -- session_version goes up by 1 on password reset; older JWTs are rejected
                   -- onboarded_at is set when /onboarding is finished; null sends the user there
password_reset_tokens  token_hash PK, user_id, expires_at, used_at null
                   -- store only a SHA-256 of the token; 1 hour expiry, single use
email_verification_tokens  token_hash PK, user_id, expires_at, used_at null
                   -- same rules as reset tokens; 24 hour expiry, single use
customers          user_id PK, stripe_customer_id unique
subscriptions      user_id, stripe_sub_id unique, status, plan('pro'), current_period_end
credit_ledger      id, user_id, delta int, reason('purchase'|'audit'|'refund'|'signup_bonus'),
                   audit_id null, stripe_event_id null unique
                   -- balance = SUM(delta). Never store a mutable balance column.
audits             id, user_id, url, domain, status('queued'|'running'|'done'|'failed'),
                   score int null, public_slug unique null, branding jsonb null, created_at
brand_settings     user_id PK, company_name null, logo_url null, accent_color null,
                   hide_webauth bool default false, updated_at
                   -- Pro white-label, edited on /branding. The logo file is in Vercel Blob
                      (public store, logos/<user_id>/<uuid>.<ext>); only its URL is stored.
                      Copied into audits.branding when a Pro audit starts, so sent reports
                      keep the branding they were made with
audit_checks       id, audit_id, kind('psi'|'page'|'links'|'security'),
                   status, result jsonb, duration_ms, error null
stripe_events      id PK (Stripe event id), type, processed_at
auth_attempts      id, kind('signin_email'|'signin_ip'|'resend_verification'|'password_reset'),
                   key (email, IP or user id), created_at
                   -- rate limiting without Redis: count rows for (kind, key) in the window;
                      /api/sweep deletes rows older than 1 day
```

Entitlement rule: active subscription (Pro) => audit allowed, up to 10 audits per rolling hour (count the user's `audits` rows with `created_at > now() - interval '1 hour'`, answer 429 if over); otherwise needs credit_ledger balance >= 1. Credit check and the -1 ledger insert happen in one transaction to prevent double spend.

## 4. Score model

Weighted 0-100: Performance 35, SEO 25, Accessibility 20, Security/Best practices 20. Each check emits a list of findings `{id, severity, title, fix}` so the report can show "top 5 fixes" ranked by impact. That list is the sales hook in outreach emails.

## 5. API surface

| Route | Purpose |
|---|---|
| `POST /api/auth/signup` | Email sign-up: company_name, company_address, team_size, email, password. Creates the user, sends the verification email |
| `POST /api/onboarding` | Every new account: choose a plan (free, pack5, pack25, pro). Google accounts also save company_name, company_address, team_size. Sets onboarded_at |
| `POST /api/audits` | Create audit, charge credit, kick off checks |
| `GET /api/audits/:id` | Poll status + partial results (owner only) |
| `GET /r/[slug]` | Public report page (SSR, `noindex` by default) |
| `POST /api/branding` | Pro: save white-label settings (multipart; logo PNG/JPEG/WebP up to 1 MB, checked by its bytes; SVG refused) |
| `GET /api/audits/:id/pdf` | PDF export (Pro: white-label) |
| `POST /api/stripe/checkout` | Create Checkout Session (`payment` for packs, `subscription` for Pro) |
| `POST /api/stripe/portal` | Billing portal session |
| `POST /api/stripe/webhook` | Stripe events |
| `POST /api/checks/*` | Internal Go checks (require `x-internal-secret`) |
| `GET /api/sweep` | Stuck-audit cleanup (require `x-cron-secret`) |

## 6. Pricing (demo values)

- Free: 2 audits on signup (signup_bonus ledger row)
- Credit packs: 5 for $5, 25 for $20 (one-time payments)
- Pro $20/mo: unlimited audits, white-label (logo, color, hide branding), PDF export

## 7. Security (the part clients will actually check)

- **SSRF guard** (users submit arbitrary URLs): only http/https on ports 80/443; resolve DNS and reject private/loopback/link-local ranges (10/8, 172.16/12, 192.168/16, 127/8, 169.254/16, ::1, fc00::/7); re-validate after every redirect (max 5); 2 MB response cap; 8s per-request timeout.
- Rate limit (no Redis): audits need a signed-in account, and free/pack users spend a credit per audit, so credits are the limit. Pro is capped at 10 audits per rolling hour via a count on `audits` (429 when over). Bots farming the 2 free audits are handled by requiring Google sign-in or a verified email before the signup_bonus is granted, not by per-IP limits.
- Internal endpoints reject requests without the shared secret.
- Passwords: hash with argon2id (`@node-rs/argon2`); minimum 8 characters, no other composition rules. Never log or return the hash.
- Sign-in: same generic error for unknown email and wrong password ("Incorrect email or password."); rate limit failed attempts via `auth_attempts`: max 5 per email and 20 per IP per 15 minutes, then answer "Too many attempts, try again later."
- Password reset: "Forgot password?" always answers "If that email has an account, we sent a link" so it doesn't reveal which emails exist. Reset link carries a random token (32 bytes), DB keeps only its hash, link expires in 1 hour and works once. A successful reset invalidates existing sessions.
- Email verification: email/password signups get a verification link (random 32-byte token, hash stored, 24 hour expiry, single use). Opening it sets `email_verified`. Google accounts count as verified. Unverified users can sign in, but the signup_bonus credits are only granted once the email is verified, so throwaway addresses can't farm free audits. "Resend link" is rate limited via `auth_attempts`: max 3 per user per hour. Forgot-password requests are limited the same way per email.
- Sign-up: validate on the server, not just in the form. company_name and company_address are required, trimmed, max 200 characters each; team_size must be one of the enum values. Answer the same way whether or not the email already exists (send existing users a "you already have an account" email instead).
- Onboarding: a signed-in user with no onboarded_at is sent to `/onboarding` (by `proxy.ts`, from the JWT) before the dashboard or any audit. Everyone picks a plan there; Google accounts also give the company details that email sign-ups gave on `/signup`. The server decides whether company details are required, not the form.
- Credentials provider requires JWT sessions in Auth.js (no database sessions); to invalidate sessions after a reset, store a `session_version` on the user and check it in the `jwt` callback.
- Webhook: raw body signature check + event-id idempotency.
- Public reports `noindex` unless the owner opts in.
- No secrets in the client bundle; Stripe keys and SMTP credentials server-only.

## 8. Repo layout

```
/app
  (marketing)/page.tsx, pricing/page.tsx
  (auth)/signin, signup, forgot-password, reset-password, verify-email, onboarding
  (app)/dashboard, audits/[id]
  r/[slug]/page.tsx
  api/audits, api/stripe/{checkout,portal,webhook}, api/sweep
/api                      <- Go functions
  checks/{psi,page,links,security}.go
/pkg/ssrf, /pkg/checks    <- shared Go guard + check logic (guard mirrored in lib/audit/ssrf.ts)
/cmd/checks-dev           <- serves the Go checks locally (next dev doesn't run them)
/lib  db/{index,schema}.ts, stripe.ts, entitlements.ts, scoring.ts, mailer.ts (Nodemailer transport)
/drizzle                  <- migrations
```

## 9. Build order

1. Schema + Auth.js (Google + email/password, reset and email verification flows) + dashboard shell
2. Audit pipeline with `page` check only (end-to-end working, no payments)
3. Add `psi`, `links`, `security`; scoring + report page
4. Stripe test mode: credit packs -> webhook -> ledger; then Pro subscription + portal
5. PDF + white-label, `/api/sweep` (also clears old `auth_attempts` rows), Pro hourly cap
6. Record a 60-90s demo: audit a site, hit 0 credits, buy a pack, webhook fires, audit runs. Run it on a real prospect for the outreach email.

## 10. Known caveats

- Stripe: test-mode keys are already in hand, so no blocker. Local webhooks: run `stripe listen --forward-to localhost:3000/api/stripe/webhook` and use the `whsec_` it prints. Deployed demo: add a test-mode webhook endpoint in the Stripe dashboard pointing at your Vercel URL and use that endpoint's separate signing secret in Vercel env vars.
- Email (Brevo): create a Brevo account, verify a single sender address (Senders & IP), then generate an SMTP key (SMTP & API). Env vars: `EMAIL_SERVER_HOST=smtp-relay.brevo.com`, `EMAIL_SERVER_PORT=587`, `EMAIL_SERVER_USER=<your Brevo SMTP login>`, `EMAIL_SERVER_PASSWORD=<SMTP key>`, `EMAIL_FROM="WebAuth <verified-sender@...>"`. The From address must be the verified sender. Port 587 uses STARTTLS, so set `secure: false` in the Nodemailer transport. Free tier is roughly 300 emails/day. If you later buy a dedicated product domain, authenticate it in Brevo and change only `EMAIL_FROM`; no code changes.
- Vercel Hobby is non-commercial; fine for a portfolio demo.
- Verify current function time limits on your Vercel plan and set `maxDuration` on the check functions.
