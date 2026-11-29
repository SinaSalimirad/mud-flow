CREATE TYPE "public"."project_status" AS ENUM('ongoing', 'active', 'pending', 'finished');--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"status" "project_status" DEFAULT 'pending' NOT NULL,
	"start_date" date,
	"end_date" date,
	"currency" varchar(3),
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_name_not_blank" CHECK ("projects"."name" ~ '[^[:space:]]'),
	CONSTRAINT "projects_dates_in_order" CHECK ("projects"."end_date" >= "projects"."start_date"),
	CONSTRAINT "projects_currency_format" CHECK ("projects"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE INDEX "projects_organization_id_idx" ON "projects" USING btree ("organization_id");