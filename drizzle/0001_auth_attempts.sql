CREATE TYPE "public"."auth_attempt_kind" AS ENUM('signin_email', 'signin_ip', 'resend_verification', 'password_reset');--> statement-breakpoint
CREATE TABLE "auth_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "auth_attempt_kind" NOT NULL,
	"key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "auth_attempts_kind_key_created_at_idx" ON "auth_attempts" USING btree ("kind","key","created_at");