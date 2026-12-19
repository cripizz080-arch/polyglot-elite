CREATE TABLE "ai_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "speaking_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"language_code" text NOT NULL,
	"task_id" text NOT NULL,
	"mode" text DEFAULT 'lab' NOT NULL,
	"exam_attempt_id" uuid,
	"status" text DEFAULT 'active' NOT NULL,
	"report" jsonb,
	"score" real,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "speaking_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"language_code" text NOT NULL,
	"cefr" text NOT NULL,
	"kind" text NOT NULL,
	"data" jsonb NOT NULL,
	"media" jsonb,
	"position" integer NOT NULL,
	"content_version" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "speaking_turns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"index" integer NOT NULL,
	"prompt" text NOT NULL,
	"transcript" text NOT NULL,
	"engine" text NOT NULL,
	"measures" jsonb NOT NULL,
	"issues" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"analysis" jsonb,
	"reply" text,
	"detected_language" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "writing_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"language_code" text NOT NULL,
	"task_id" text NOT NULL,
	"mode" text DEFAULT 'lab' NOT NULL,
	"exam_attempt_id" uuid,
	"text" text DEFAULT '' NOT NULL,
	"checks" integer DEFAULT 0 NOT NULL,
	"first_issues" jsonb,
	"issues" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"drafts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"review" jsonb,
	"score" real,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "writing_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"language_code" text NOT NULL,
	"cefr" text NOT NULL,
	"genre" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer NOT NULL,
	"content_version" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "speaking_sessions" ADD CONSTRAINT "speaking_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "speaking_sessions" ADD CONSTRAINT "speaking_sessions_task_id_speaking_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."speaking_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "speaking_tasks" ADD CONSTRAINT "speaking_tasks_language_code_languages_code_fk" FOREIGN KEY ("language_code") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "speaking_turns" ADD CONSTRAINT "speaking_turns_session_id_speaking_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."speaking_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "writing_submissions" ADD CONSTRAINT "writing_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "writing_submissions" ADD CONSTRAINT "writing_submissions_task_id_writing_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."writing_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "writing_tasks" ADD CONSTRAINT "writing_tasks_language_code_languages_code_fk" FOREIGN KEY ("language_code") REFERENCES "public"."languages"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_usage_user_idx" ON "ai_usage" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "speaking_sessions_user_idx" ON "speaking_sessions" USING btree ("user_id","language_code");--> statement-breakpoint
CREATE INDEX "speaking_tasks_lang_idx" ON "speaking_tasks" USING btree ("language_code");--> statement-breakpoint
CREATE UNIQUE INDEX "speaking_turns_session_idx" ON "speaking_turns" USING btree ("session_id","index");--> statement-breakpoint
CREATE INDEX "writing_submissions_user_idx" ON "writing_submissions" USING btree ("user_id","language_code");--> statement-breakpoint
CREATE INDEX "writing_tasks_lang_idx" ON "writing_tasks" USING btree ("language_code");