CREATE TYPE "public"."mud_pit_role" AS ENUM('active', 'reserve', 'not-mud', 'unknown');
--> statement-breakpoint
CREATE TABLE "mud_pit_configurations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "name" varchar(255) NOT NULL,
  "description" text,
  "revision" integer NOT NULL,
  "supersedes_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "pit_config_well_id_unique" UNIQUE("well_id", "id"),
  CONSTRAINT "pit_config_supersedes_unique" UNIQUE("supersedes_id"),
  CONSTRAINT "pit_config_name_nonblank" CHECK ("mud_pit_configurations"."name" ~ '[^[:space:]]'),
  CONSTRAINT "pit_config_revision_valid" CHECK (("mud_pit_configurations"."revision" = 1 AND "mud_pit_configurations"."supersedes_id" IS NULL) OR ("mud_pit_configurations"."revision" > 1 AND "mud_pit_configurations"."supersedes_id" IS NOT NULL AND "mud_pit_configurations"."supersedes_id" <> "mud_pit_configurations"."id"))
);
--> statement-breakpoint
ALTER TABLE "mud_pit_configurations" ADD CONSTRAINT "mud_pit_configurations_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "mud_pit_configurations" ADD CONSTRAINT "pit_config_parent_fk" FOREIGN KEY ("well_id", "supersedes_id") REFERENCES "public"."mud_pit_configurations"("well_id", "id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "pit_config_well_created_idx" ON "mud_pit_configurations" USING btree ("well_id", "created_at", "id");
--> statement-breakpoint
CREATE TABLE "mud_pit_configuration_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "configuration_id" uuid NOT NULL,
  "position" integer NOT NULL,
  "name" varchar(255) NOT NULL,
  "capacity_bbl" numeric(12, 3) NOT NULL,
  "pit_role" "public"."mud_pit_role" NOT NULL,
  "volume_bbl" numeric(12, 3),
  "density_pcf" numeric(8, 3),
  "mud_type" varchar(255),
  CONSTRAINT "pit_item_position_unique" UNIQUE("configuration_id", "position"),
  CONSTRAINT "pit_item_position_valid" CHECK ("mud_pit_configuration_items"."position" BETWEEN 1 AND 50),
  CONSTRAINT "pit_item_name_nonblank" CHECK ("mud_pit_configuration_items"."name" ~ '[^[:space:]]'),
  CONSTRAINT "pit_item_capacity_valid" CHECK ("mud_pit_configuration_items"."capacity_bbl" > 0 AND "mud_pit_configuration_items"."capacity_bbl" <> 'NaN'::numeric),
  CONSTRAINT "pit_item_volume_valid" CHECK ("mud_pit_configuration_items"."volume_bbl" IS NULL OR ("mud_pit_configuration_items"."volume_bbl" >= 0 AND "mud_pit_configuration_items"."volume_bbl" <= "mud_pit_configuration_items"."capacity_bbl")),
  CONSTRAINT "pit_item_density_valid" CHECK ("mud_pit_configuration_items"."density_pcf" IS NULL OR ("mud_pit_configuration_items"."density_pcf" > 0 AND "mud_pit_configuration_items"."density_pcf" <> 'NaN'::numeric)),
  CONSTRAINT "pit_item_mud_type_valid" CHECK ("mud_pit_configuration_items"."mud_type" IS NULL OR "mud_pit_configuration_items"."mud_type" ~ '[^[:space:]]')
);
--> statement-breakpoint
ALTER TABLE "mud_pit_configuration_items" ADD CONSTRAINT "pit_item_configuration_fk" FOREIGN KEY ("configuration_id") REFERENCES "public"."mud_pit_configurations"("id") ON DELETE no action ON UPDATE no action;
