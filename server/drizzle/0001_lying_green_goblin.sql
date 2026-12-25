CREATE TYPE "public"."form_theme" AS ENUM('minimal', 'romantic', 'funny', 'serious', 'sad');--> statement-breakpoint
ALTER TABLE "form_questions" ADD COLUMN "theme" "form_theme";--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "theme" "form_theme" DEFAULT 'romantic' NOT NULL;