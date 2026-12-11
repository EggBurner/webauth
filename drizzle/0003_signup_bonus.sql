CREATE UNIQUE INDEX "credit_ledger_signup_bonus_idx" ON "credit_ledger" USING btree ("user_id") WHERE "credit_ledger"."reason" = 'signup_bonus';--> statement-breakpoint
-- Backfill: verified accounts created before the bonus was granted get it now.
INSERT INTO "credit_ledger" ("user_id", "delta", "reason")
SELECT "id", 2, 'signup_bonus' FROM "users" WHERE "email_verified" IS NOT NULL
ON CONFLICT ("user_id") WHERE "reason" = 'signup_bonus' DO NOTHING;
