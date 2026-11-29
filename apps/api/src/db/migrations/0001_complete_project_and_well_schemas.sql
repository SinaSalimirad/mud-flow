-- For a populated database, add this nullable column and fill it with the
-- real field for each project before running this migration.
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "field" text;--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM "projects" WHERE "field" IS NULL OR "field" !~ '[^[:space:]]') THEN
		RAISE EXCEPTION 'Existing projects need a field before this migration can run'
			USING HINT = 'Add projects.field as nullable text if needed, then populate it with each project field and retry.';
	END IF;
END
$$;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "field" SET NOT NULL;--> statement-breakpoint
CREATE TYPE "public"."rig_type" AS ENUM('onshore', 'offshore');--> statement-breakpoint
CREATE TYPE "public"."well_designation" AS ENUM('exploration', 'appraisal', 'development', 'injection', 'observation');--> statement-breakpoint
CREATE TYPE "public"."well_status" AS ENUM('ongoing', 'active', 'pending', 'finished', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."well_type" AS ENUM('vertical', 'directional');--> statement-breakpoint
ALTER TYPE "public"."project_status" ADD VALUE 'suspended';--> statement-breakpoint
CREATE TABLE "wells" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"designation" "well_designation",
	"well_type" "well_type",
	"status" "well_status" DEFAULT 'pending' NOT NULL,
	"spud_date" date,
	"rig_name" text NOT NULL,
	"rig_type" "rig_type",
	"water_depth" numeric(12, 5),
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wells_project_id_name_unique" UNIQUE("project_id","name"),
	CONSTRAINT "wells_water_depth_offshore_only" CHECK ("wells"."water_depth" IS NULL OR "wells"."rig_type" IS NOT DISTINCT FROM 'offshore'),
	CONSTRAINT "wells_water_depth_non_negative" CHECK ("wells"."water_depth" >= 0 AND "wells"."water_depth" <> 'NaN'::numeric)
);
--> statement-breakpoint
ALTER TABLE "wells" ADD CONSTRAINT "wells_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_field_not_blank" CHECK ("projects"."field" ~ '[^[:space:]]');
