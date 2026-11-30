CREATE TYPE "public"."solids_control_type" AS ENUM('shaker', 'mud-cleaner', 'desander', 'desilter', 'centrifuge', 'degasser', 'other');
--> statement-breakpoint
CREATE TYPE "public"."screen_designation_basis" AS ENUM('unknown', 'api', 'mesh');
--> statement-breakpoint
CREATE TABLE "solids_control_configurations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "name" varchar(255) NOT NULL,
  "description" text,
  "revision" integer NOT NULL,
  "supersedes_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "sce_config_well_id_unique" UNIQUE("well_id", "id"),
  CONSTRAINT "sce_config_supersedes_unique" UNIQUE("supersedes_id"),
  CONSTRAINT "sce_config_name_nonblank" CHECK ("solids_control_configurations"."name" ~ '[^[:space:]]'),
  CONSTRAINT "sce_config_revision_valid" CHECK (("solids_control_configurations"."revision" = 1 AND "solids_control_configurations"."supersedes_id" IS NULL) OR ("solids_control_configurations"."revision" > 1 AND "solids_control_configurations"."supersedes_id" IS NOT NULL AND "solids_control_configurations"."supersedes_id" <> "solids_control_configurations"."id"))
);
--> statement-breakpoint
ALTER TABLE "solids_control_configurations" ADD CONSTRAINT "solids_control_configurations_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "solids_control_configurations" ADD CONSTRAINT "sce_config_parent_fk" FOREIGN KEY ("well_id", "supersedes_id") REFERENCES "public"."solids_control_configurations"("well_id", "id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "sce_config_well_created_idx" ON "solids_control_configurations" USING btree ("well_id", "created_at", "id");
--> statement-breakpoint
CREATE TABLE "solids_control_configuration_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "configuration_id" uuid NOT NULL,
  "position" integer NOT NULL,
  "name" varchar(255) NOT NULL,
  "model" varchar(255),
  "equipment_type" "public"."solids_control_type" NOT NULL,
  "manufacturer" varchar(255),
  "screen_designation" varchar(255),
  "screen_basis" "public"."screen_designation_basis" NOT NULL,
  "usage" varchar(255),
  "hours_used" numeric(4, 2),
  "previous_cumulative_hours" numeric(12, 2),
  CONSTRAINT "sce_item_position_unique" UNIQUE("configuration_id", "position"),
  CONSTRAINT "sce_item_position_valid" CHECK ("solids_control_configuration_items"."position" BETWEEN 1 AND 50),
  CONSTRAINT "sce_item_name_nonblank" CHECK ("solids_control_configuration_items"."name" ~ '[^[:space:]]'),
  CONSTRAINT "sce_item_screen_basis_valid" CHECK ("solids_control_configuration_items"."screen_designation" IS NOT NULL OR "solids_control_configuration_items"."screen_basis" = 'unknown'),
  CONSTRAINT "sce_item_hours_valid" CHECK ("solids_control_configuration_items"."hours_used" IS NULL OR "solids_control_configuration_items"."hours_used" BETWEEN 0 AND 24),
  CONSTRAINT "sce_item_previous_hours_valid" CHECK ("solids_control_configuration_items"."previous_cumulative_hours" IS NULL OR ("solids_control_configuration_items"."previous_cumulative_hours" >= 0 AND "solids_control_configuration_items"."previous_cumulative_hours" <> 'NaN'::numeric))
);
--> statement-breakpoint
ALTER TABLE "solids_control_configuration_items" ADD CONSTRAINT "sce_item_configuration_fk" FOREIGN KEY ("configuration_id") REFERENCES "public"."solids_control_configurations"("id") ON DELETE no action ON UPDATE no action;
