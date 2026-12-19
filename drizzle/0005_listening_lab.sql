CREATE TABLE "listening_progress" (
	"user_id" uuid NOT NULL,
	"listening_id" text NOT NULL,
	"language_code" text NOT NULL,
	"plays" integer DEFAULT 0 NOT NULL,
	"min_rate" real DEFAULT 1 NOT NULL,
	"transcript_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"first_score" real,
	"best_score" real,
	"unaided" boolean,
	"completed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listening_progress_user_id_listening_id_pk" PRIMARY KEY("user_id","listening_id")
);
--> statement-breakpoint
CREATE TABLE "listenings" (
	"id" text PRIMARY KEY NOT NULL,
	"language_code" text NOT NULL,
	"cefr" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" jsonb NOT NULL,
	"genre" text NOT NULL,
	"source" jsonb NOT NULL,
	"situation" jsonb NOT NULL,
	"objectives" jsonb NOT NULL,
	"pace" text NOT NULL,
	"speakers" jsonb NOT NULL,
	"lines" jsonb NOT NULL,
	"glossary" jsonb NOT NULL,
	"tasks" jsonb NOT NULL,
	"media" jsonb NOT NULL,
	"word_count" integer NOT NULL,
	"position" integer NOT NULL,
	"content_version" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listening_progress" ADD CONSTRAINT "listening_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listening_progress" ADD CONSTRAINT "listening_progress_listening_id_listenings_id_fk" FOREIGN KEY ("listening_id") REFERENCES "public"."listenings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listenings" ADD CONSTRAINT "listenings_language_code_languages_code_fk" FOREIGN KEY ("language_code") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listenings_lang_idx" ON "listenings" USING btree ("language_code");