CREATE TABLE "brand_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"company_name" text,
	"logo_url" text,
	"accent_color" text,
	"hide_webauth" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "brand_settings" ADD CONSTRAINT "brand_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;