CREATE TABLE "level_evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"language_code" text NOT NULL,
	"skill" text NOT NULL,
	"cefr" text NOT NULL,
	"score" real NOT NULL,
	"weight" real NOT NULL,
	"source" text NOT NULL,
	"ref_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "srs_cards" ADD COLUMN "exposures" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "srs_cards" ADD COLUMN "uses" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "srs_cards" ADD COLUMN "last_seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "srs_cards" ADD COLUMN "last_used_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "level_evidence" ADD CONSTRAINT "level_evidence_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "level_evidence_user_lang_idx" ON "level_evidence" USING btree ("user_id","language_code","created_at");