CREATE TYPE "public"."navigation_action" AS ENUM('next', 'goto', 'submit', 'end_no_submit');--> statement-breakpoint
CREATE TYPE "public"."question_type" AS ENUM('single_select', 'multi_select', 'text', 'date', 'time', 'datetime');--> statement-breakpoint
CREATE TABLE "admins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admins_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "form_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_id" uuid NOT NULL,
	"order_index" integer NOT NULL,
	"question_text" text NOT NULL,
	"description" text,
	"question_type" "question_type" NOT NULL,
	"is_required" boolean DEFAULT true NOT NULL,
	"allow_back" boolean DEFAULT true NOT NULL,
	"default_action" "navigation_action" DEFAULT 'next' NOT NULL,
	"default_next_question_id" uuid,
	"default_end_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "form_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form_id" uuid NOT NULL,
	"verified_first_name" text NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"email_sent_at" timestamp with time zone,
	"email_error" text
);
--> statement-breakpoint
CREATE TABLE "forms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admin_id" uuid NOT NULL,
	"hash_id" text NOT NULL,
	"internal_title" text NOT NULL,
	"expected_first_name" text NOT NULL,
	"welcome_heading" text NOT NULL,
	"welcome_description" text,
	"submit_confirmation_message" text NOT NULL,
	"notification_email" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"expires_at" timestamp with time zone,
	"consumed_at" timestamp with time zone,
	"failed_name_attempts" integer DEFAULT 0 NOT NULL,
	"name_locked_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"order_index" integer NOT NULL,
	"label" text NOT NULL,
	"action_type" "navigation_action" DEFAULT 'next' NOT NULL,
	"target_question_id" uuid,
	"custom_end_message" text
);
--> statement-breakpoint
CREATE TABLE "submission_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"question_snapshot" text NOT NULL,
	"answer_value" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "form_questions" ADD CONSTRAINT "form_questions_form_id_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_questions" ADD CONSTRAINT "form_questions_default_next_question_id_form_questions_id_fk" FOREIGN KEY ("default_next_question_id") REFERENCES "public"."form_questions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_form_id_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forms" ADD CONSTRAINT "forms_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_options" ADD CONSTRAINT "question_options_question_id_form_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."form_questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_options" ADD CONSTRAINT "question_options_target_question_id_form_questions_id_fk" FOREIGN KEY ("target_question_id") REFERENCES "public"."form_questions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_answers" ADD CONSTRAINT "submission_answers_submission_id_form_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."form_submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_answers" ADD CONSTRAINT "submission_answers_question_id_form_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."form_questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "form_questions_form_order_idx" ON "form_questions" USING btree ("form_id","order_index");--> statement-breakpoint
CREATE UNIQUE INDEX "form_submissions_form_id_uq" ON "form_submissions" USING btree ("form_id");--> statement-breakpoint
CREATE UNIQUE INDEX "forms_hash_id_uq" ON "forms" USING btree ("hash_id");--> statement-breakpoint
CREATE INDEX "forms_admin_id_idx" ON "forms" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "question_options_question_order_idx" ON "question_options" USING btree ("question_id","order_index");--> statement-breakpoint
CREATE INDEX "submission_answers_submission_idx" ON "submission_answers" USING btree ("submission_id");