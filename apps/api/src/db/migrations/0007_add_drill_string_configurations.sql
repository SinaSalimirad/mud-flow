CREATE TYPE "public"."drill_string_tool_type" AS ENUM('drill-pipe', 'heavy-weight-drill-pipe', 'drill-collar', 'bit', 'mud-motor', 'mwd', 'lwd', 'stabilizer', 'jar', 'sub', 'scraper', 'whipstock', 'other');
--> statement-breakpoint
CREATE TYPE "public"."drill_string_length_mode" AS ENUM('fixed', 'remainder');
--> statement-breakpoint
CREATE TYPE "public"."drill_string_geometry_mode" AS ENUM('uniform-tubular', 'unmodeled');
--> statement-breakpoint
CREATE TABLE "drill_string_configurations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "name" varchar(255) NOT NULL,
  "description" text,
  "reference_length_m" numeric(10, 2),
  "downhole_pressure_loss_psi" numeric(12, 2),
  "revision" integer NOT NULL,
  "supersedes_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "ds_config_well_id_unique" UNIQUE("well_id", "id"),
  CONSTRAINT "ds_config_supersedes_unique" UNIQUE("supersedes_id"),
  CONSTRAINT "ds_config_name_nonblank" CHECK ("drill_string_configurations"."name" ~ '[^[:space:]]'),
  CONSTRAINT "ds_config_revision_valid" CHECK (("drill_string_configurations"."revision" = 1 AND "drill_string_configurations"."supersedes_id" IS NULL) OR ("drill_string_configurations"."revision" > 1 AND "drill_string_configurations"."supersedes_id" IS NOT NULL AND "drill_string_configurations"."supersedes_id" <> "drill_string_configurations"."id")),
  CONSTRAINT "ds_config_length_valid" CHECK ("drill_string_configurations"."reference_length_m" IS NULL OR ("drill_string_configurations"."reference_length_m" >= 0 AND "drill_string_configurations"."reference_length_m" <> 'NaN'::numeric)),
  CONSTRAINT "ds_config_pressure_valid" CHECK ("drill_string_configurations"."downhole_pressure_loss_psi" IS NULL OR ("drill_string_configurations"."downhole_pressure_loss_psi" >= 0 AND "drill_string_configurations"."downhole_pressure_loss_psi" <> 'NaN'::numeric))
);
--> statement-breakpoint
ALTER TABLE "drill_string_configurations" ADD CONSTRAINT "drill_string_configurations_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "drill_string_configurations" ADD CONSTRAINT "ds_config_parent_fk" FOREIGN KEY ("well_id", "supersedes_id") REFERENCES "public"."drill_string_configurations"("well_id", "id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "ds_config_well_created_idx" ON "drill_string_configurations" USING btree ("well_id", "created_at", "id");
--> statement-breakpoint
CREATE TABLE "drill_string_components" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "configuration_id" uuid NOT NULL,
  "position" integer NOT NULL,
  "name" varchar(255) NOT NULL,
  "tool_type" "public"."drill_string_tool_type" NOT NULL,
  "is_bha" boolean NOT NULL,
  "length_mode" "public"."drill_string_length_mode" NOT NULL,
  "length_m" numeric(10, 2),
  "geometry_mode" "public"."drill_string_geometry_mode" NOT NULL,
  "outer_diameter_inch" numeric(10, 6),
  "inner_diameter_inch" numeric(10, 6),
  CONSTRAINT "ds_component_position_unique" UNIQUE("configuration_id", "position"),
  CONSTRAINT "ds_component_position_valid" CHECK ("drill_string_components"."position" BETWEEN 1 AND 200),
  CONSTRAINT "ds_component_name_nonblank" CHECK ("drill_string_components"."name" ~ '[^[:space:]]'),
  CONSTRAINT "ds_component_length_valid" CHECK (("drill_string_components"."length_mode" = 'fixed' AND "drill_string_components"."length_m" IS NOT NULL AND "drill_string_components"."length_m" >= 0 AND "drill_string_components"."length_m" <> 'NaN'::numeric) OR ("drill_string_components"."length_mode" = 'remainder' AND "drill_string_components"."position" = 1 AND "drill_string_components"."length_m" IS NULL)),
  CONSTRAINT "ds_component_od_valid" CHECK ("drill_string_components"."outer_diameter_inch" IS NULL OR ("drill_string_components"."outer_diameter_inch" > 0 AND "drill_string_components"."outer_diameter_inch" <> 'NaN'::numeric)),
  CONSTRAINT "ds_component_id_valid" CHECK ("drill_string_components"."inner_diameter_inch" IS NULL OR ("drill_string_components"."inner_diameter_inch" >= 0 AND "drill_string_components"."inner_diameter_inch" <> 'NaN'::numeric)),
  CONSTRAINT "ds_component_diameters_valid" CHECK ("drill_string_components"."outer_diameter_inch" IS NULL OR "drill_string_components"."inner_diameter_inch" IS NULL OR "drill_string_components"."outer_diameter_inch" > "drill_string_components"."inner_diameter_inch"),
  CONSTRAINT "ds_component_geometry_valid" CHECK ("drill_string_components"."geometry_mode" <> 'uniform-tubular' OR ("drill_string_components"."outer_diameter_inch" IS NOT NULL AND "drill_string_components"."inner_diameter_inch" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "drill_string_components" ADD CONSTRAINT "ds_component_configuration_fk" FOREIGN KEY ("configuration_id") REFERENCES "public"."drill_string_configurations"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE "drill_string_bit_details" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "configuration_id" uuid NOT NULL,
  "bit_type" varchar(255),
  "bit_size_inch" numeric(10, 6),
  "manufacturer" varchar(255),
  "known_tfa_in2" numeric(12, 6),
  CONSTRAINT "ds_bit_configuration_unique" UNIQUE("configuration_id"),
  CONSTRAINT "ds_bit_type_nonblank" CHECK ("drill_string_bit_details"."bit_type" IS NULL OR "drill_string_bit_details"."bit_type" ~ '[^[:space:]]'),
  CONSTRAINT "ds_bit_manufacturer_nonblank" CHECK ("drill_string_bit_details"."manufacturer" IS NULL OR "drill_string_bit_details"."manufacturer" ~ '[^[:space:]]'),
  CONSTRAINT "ds_bit_size_valid" CHECK ("drill_string_bit_details"."bit_size_inch" IS NULL OR ("drill_string_bit_details"."bit_size_inch" > 0 AND "drill_string_bit_details"."bit_size_inch" <> 'NaN'::numeric)),
  CONSTRAINT "ds_bit_tfa_valid" CHECK ("drill_string_bit_details"."known_tfa_in2" IS NULL OR ("drill_string_bit_details"."known_tfa_in2" > 0 AND "drill_string_bit_details"."known_tfa_in2" <> 'NaN'::numeric))
);
--> statement-breakpoint
ALTER TABLE "drill_string_bit_details" ADD CONSTRAINT "ds_bit_configuration_fk" FOREIGN KEY ("configuration_id") REFERENCES "public"."drill_string_configurations"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE "drill_string_bit_nozzles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "bit_id" uuid NOT NULL,
  "size_32nd_inch" integer NOT NULL,
  "quantity" integer NOT NULL,
  CONSTRAINT "ds_nozzle_size_unique" UNIQUE("bit_id", "size_32nd_inch"),
  CONSTRAINT "ds_nozzle_size_valid" CHECK ("drill_string_bit_nozzles"."size_32nd_inch" BETWEEN 1 AND 256),
  CONSTRAINT "ds_nozzle_quantity_valid" CHECK ("drill_string_bit_nozzles"."quantity" BETWEEN 1 AND 100)
);
--> statement-breakpoint
ALTER TABLE "drill_string_bit_nozzles" ADD CONSTRAINT "ds_nozzle_bit_fk" FOREIGN KEY ("bit_id") REFERENCES "public"."drill_string_bit_details"("id") ON DELETE no action ON UPDATE no action;
