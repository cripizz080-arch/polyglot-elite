CREATE TABLE "lexicon_entries" (
	"language_code" text NOT NULL,
	"lemma" text NOT NULL,
	"data" jsonb NOT NULL,
	"content_version" integer NOT NULL,
	CONSTRAINT "lexicon_entries_language_code_lemma_pk" PRIMARY KEY("language_code","lemma")
);
--> statement-breakpoint
ALTER TABLE "readings" ADD COLUMN "objectives" jsonb DEFAULT '{"grammar":[],"comprehension":[]}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "readings" ADD COLUMN "profile" jsonb;--> statement-breakpoint
ALTER TABLE "readings" ADD COLUMN "analysis" jsonb;--> statement-breakpoint
ALTER TABLE "vocab_items" ADD COLUMN "origin" text DEFAULT 'course' NOT NULL;--> statement-breakpoint
ALTER TABLE "vocab_items" ADD COLUMN "owner_id" uuid;--> statement-breakpoint
ALTER TABLE "vocab_items" ADD COLUMN "context" jsonb;--> statement-breakpoint
ALTER TABLE "vocab_items" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "lexicon_entries" ADD CONSTRAINT "lexicon_entries_language_code_languages_code_fk" FOREIGN KEY ("language_code") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocab_items" ADD CONSTRAINT "vocab_items_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "vocab_owner_idx" ON "vocab_items" USING btree ("owner_id");