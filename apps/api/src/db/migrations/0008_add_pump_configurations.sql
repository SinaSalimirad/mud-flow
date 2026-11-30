CREATE TYPE "public"."mud_pump_type" AS ENUM('triplex', 'duplex');
--> statement-breakpoint
CREATE TYPE "public"."mud_pump_operating_state" AS ENUM('running', 'stopped', 'unknown');
--> statement-breakpoint
CREATE TABLE "pump_configurations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "name" varchar(255) NOT NULL,
  "description" text,
  "standpipe_pressure_psi" numeric(10, 2),
  "revision" integer NOT NULL,
  "supersedes_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "pump_config_well_id_unique" UNIQUE("well_id", "id"),
  CONSTRAINT "pump_config_supersedes_unique" UNIQUE("supersedes_id"),
  CONSTRAINT "pump_config_name_nonblank" CHECK ("pump_configurations"."name" ~ '[^[:space:]]'),
  CONSTRAINT "pump_config_revision_valid" CHECK (("pump_configurations"."revision" = 1 AND "pump_configurations"."supersedes_id" IS NULL) OR ("pump_configurations"."revision" > 1 AND "pump_configurations"."supersedes_id" IS NOT NULL AND "pump_configurations"."supersedes_id" <> "pump_configurations"."id")),
  CONSTRAINT "pump_config_pressure_valid" CHECK ("pump_configurations"."standpipe_pressure_psi" IS NULL OR ("pump_configurations"."standpipe_pressure_psi" >= 0 AND "pump_configurations"."standpipe_pressure_psi" <> 'NaN'::numeric))
);
--> statement-breakpoint
ALTER TABLE "pump_configurations" ADD CONSTRAINT "pump_configurations_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "pump_configurations" ADD CONSTRAINT "pump_config_parent_fk" FOREIGN KEY ("well_id", "supersedes_id") REFERENCES "public"."pump_configurations"("well_id", "id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "pump_config_well_created_idx" ON "pump_configurations" USING btree ("well_id", "created_at", "id");
--> statement-breakpoint
CREATE TABLE "pump_configuration_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "configuration_id" uuid NOT NULL,
  "position" integer NOT NULL,
  "name" varchar(255) NOT NULL,
  "model" varchar(255) NOT NULL,
  "pump_type" "public"."mud_pump_type" NOT NULL,
  "stroke_length_inch" numeric(8, 4) NOT NULL,
  "liner_diameter_inch" numeric(8, 4) NOT NULL,
  "rod_diameter_inch" numeric(8, 4),
  "efficiency_pct" numeric(5, 2) NOT NULL,
  "operating_state" "public"."mud_pump_operating_state" NOT NULL,
  "strokes_per_minute" numeric(8, 2),
  "measured_output_gal_per_stroke" numeric(10, 6),
  CONSTRAINT "pump_item_position_unique" UNIQUE("configuration_id", "position"),
  CONSTRAINT "pump_item_position_valid" CHECK ("pump_configuration_items"."position" BETWEEN 1 AND 50),
  CONSTRAINT "pump_item_name_nonblank" CHECK ("pump_configuration_items"."name" ~ '[^[:space:]]' AND "pump_configuration_items"."model" ~ '[^[:space:]]'),
  CONSTRAINT "pump_item_stroke_valid" CHECK ("pump_configuration_items"."stroke_length_inch" > 0 AND "pump_configuration_items"."stroke_length_inch" <> 'NaN'::numeric),
  CONSTRAINT "pump_item_liner_valid" CHECK ("pump_configuration_items"."liner_diameter_inch" > 0 AND "pump_configuration_items"."liner_diameter_inch" <> 'NaN'::numeric),
  CONSTRAINT "pump_item_rod_valid" CHECK ("pump_configuration_items"."rod_diameter_inch" IS NULL OR ("pump_configuration_items"."pump_type" = 'duplex' AND "pump_configuration_items"."rod_diameter_inch" > 0 AND "pump_configuration_items"."rod_diameter_inch" < "pump_configuration_items"."liner_diameter_inch")),
  CONSTRAINT "pump_item_efficiency_valid" CHECK ("pump_configuration_items"."efficiency_pct" BETWEEN 0 AND 100),
  CONSTRAINT "pump_item_spm_valid" CHECK (("pump_configuration_items"."operating_state" = 'running' AND "pump_configuration_items"."strokes_per_minute" IS NOT NULL AND "pump_configuration_items"."strokes_per_minute" > 0 AND "pump_configuration_items"."strokes_per_minute" <> 'NaN'::numeric) OR ("pump_configuration_items"."operating_state" = 'stopped' AND "pump_configuration_items"."strokes_per_minute" IS NOT NULL AND "pump_configuration_items"."strokes_per_minute" = 0) OR ("pump_configuration_items"."operating_state" = 'unknown' AND "pump_configuration_items"."strokes_per_minute" IS NULL)),
  CONSTRAINT "pump_item_measured_valid" CHECK ("pump_configuration_items"."measured_output_gal_per_stroke" IS NULL OR ("pump_configuration_items"."measured_output_gal_per_stroke" > 0 AND "pump_configuration_items"."measured_output_gal_per_stroke" <> 'NaN'::numeric))
);
--> statement-breakpoint
ALTER TABLE "pump_configuration_items" ADD CONSTRAINT "pump_item_configuration_fk" FOREIGN KEY ("configuration_id") REFERENCES "public"."pump_configurations"("id") ON DELETE no action ON UPDATE no action;
