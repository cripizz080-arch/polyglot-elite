CREATE TABLE "reading_progress" (
	"user_id" uuid NOT NULL,
	"reading_id" text NOT NULL,
	"language_code" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"first_score" real NOT NULL,
	"best_score" real NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_progress_user_id_reading_id_pk" PRIMARY KEY("user_id","reading_id")
);
--> statement-breakpoint
CREATE TABLE "readings" (
	"id" text PRIMARY KEY NOT NULL,
	"language_code" text NOT NULL,
	"cefr" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" jsonb NOT NULL,
	"genre" text NOT NULL,
	"source" jsonb NOT NULL,
	"paragraphs" jsonb NOT NULL,
	"notes" jsonb NOT NULL,
	"glossary" jsonb NOT NULL,
	"questions" jsonb NOT NULL,
	"word_count" integer NOT NULL,
	"position" integer NOT NULL,
	"content_version" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_reading_id_readings_id_fk" FOREIGN KEY ("reading_id") REFERENCES "public"."readings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "readings" ADD CONSTRAINT "readings_language_code_languages_code_fk" FOREIGN KEY ("language_code") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "readings_lang_idx" ON "readings" USING btree ("language_code");