CREATE TYPE "public"."inventory_unit" AS ENUM('kg', 'lb', 'mt', 'gal', 'lit', 'm3', 'bbl', 'pcs', 'set', 'm x m', 'cm x cm');
--> statement-breakpoint
CREATE TYPE "public"."inventory_origin" AS ENUM('local', 'foreign', 'unknown');
--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" ADD CONSTRAINT "inv_program_section_well_id_unique" UNIQUE("well_id", "id");
--> statement-breakpoint
CREATE TABLE "inventory_products" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "code" varchar(50) NOT NULL,
  "name" varchar(255) NOT NULL,
  "package_quantity" numeric(12, 3),
  "package_unit" "public"."inventory_unit",
  "width" numeric(12, 3),
  "height" numeric(12, 3),
  "sg" numeric(8, 4),
  "origin" "public"."inventory_origin" NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "inv_product_well_code_unique" UNIQUE("well_id", "code"),
  CONSTRAINT "inv_product_well_id_unique" UNIQUE("well_id", "id"),
  CONSTRAINT "inv_product_code_valid" CHECK ("inventory_products"."code" ~ '^[A-Z0-9_-]+$'),
  CONSTRAINT "inv_product_name_valid" CHECK ("inventory_products"."name" ~ '[^[:space:]]'),
  CONSTRAINT "inv_product_package_quantity_valid" CHECK ("inventory_products"."package_quantity" IS NULL OR ("inventory_products"."package_quantity" > 0 AND "inventory_products"."package_quantity" <> 'NaN'::numeric)),
  CONSTRAINT "inv_product_width_valid" CHECK ("inventory_products"."width" IS NULL OR ("inventory_products"."width" > 0 AND "inventory_products"."width" <> 'NaN'::numeric)),
  CONSTRAINT "inv_product_height_valid" CHECK ("inventory_products"."height" IS NULL OR ("inventory_products"."height" > 0 AND "inventory_products"."height" <> 'NaN'::numeric)),
  CONSTRAINT "inv_product_sg_valid" CHECK ("inventory_products"."sg" IS NULL OR ("inventory_products"."sg" > 0 AND "inventory_products"."sg" <> 'NaN'::numeric)),
  CONSTRAINT "inv_product_package_valid" CHECK (("inventory_products"."package_unit" IS NULL AND "inventory_products"."package_quantity" IS NULL AND "inventory_products"."width" IS NULL AND "inventory_products"."height" IS NULL) OR ("inventory_products"."package_unit" IS NOT NULL AND "inventory_products"."package_unit" NOT IN ('m x m', 'cm x cm') AND "inventory_products"."package_quantity" IS NOT NULL AND "inventory_products"."width" IS NULL AND "inventory_products"."height" IS NULL) OR ("inventory_products"."package_unit" IS NOT NULL AND "inventory_products"."package_unit" IN ('m x m', 'cm x cm') AND "inventory_products"."package_quantity" IS NULL AND "inventory_products"."width" IS NOT NULL AND "inventory_products"."height" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "inventory_products" ADD CONSTRAINT "inventory_products_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE "inventory_movements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "product_id" uuid NOT NULL,
  "report_date" date NOT NULL,
  "sequence" integer NOT NULL,
  "section_id" uuid,
  "section_label" varchar(255),
  "initial_stock" numeric(12, 3) NOT NULL,
  "received" numeric(12, 3) NOT NULL,
  "used" numeric(12, 3) NOT NULL,
  "backload" numeric(12, 3) NOT NULL,
  "unit_price" numeric(12, 4),
  "currency" varchar(3),
  "note" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "inv_movement_product_date_seq_unique" UNIQUE("well_id", "product_id", "report_date", "sequence"),
  CONSTRAINT "inv_movement_sequence_valid" CHECK ("inventory_movements"."sequence" > 0),
  CONSTRAINT "inv_movement_section_label_valid" CHECK (("inventory_movements"."section_id" IS NULL AND "inventory_movements"."section_label" IS NULL) OR ("inventory_movements"."section_id" IS NOT NULL AND "inventory_movements"."section_label" IS NOT NULL AND "inventory_movements"."section_label" ~ '[^[:space:]]')),
  CONSTRAINT "inv_movement_stock_valid" CHECK ("inventory_movements"."initial_stock" >= 0 AND "inventory_movements"."initial_stock" <> 'NaN'::numeric AND "inventory_movements"."received" >= 0 AND "inventory_movements"."received" <> 'NaN'::numeric AND "inventory_movements"."used" >= 0 AND "inventory_movements"."used" <> 'NaN'::numeric AND "inventory_movements"."backload" >= 0 AND "inventory_movements"."backload" <> 'NaN'::numeric AND ("inventory_movements"."initial_stock" + "inventory_movements"."received" - "inventory_movements"."used" - "inventory_movements"."backload") BETWEEN 0 AND 999999999.999),
  CONSTRAINT "inv_movement_price_valid" CHECK (("inventory_movements"."unit_price" IS NULL AND "inventory_movements"."currency" IS NULL) OR ("inventory_movements"."unit_price" IS NOT NULL AND "inventory_movements"."unit_price" >= 0 AND "inventory_movements"."unit_price" <> 'NaN'::numeric AND "inventory_movements"."currency" IS NOT NULL AND "inventory_movements"."currency" ~ '^[A-Z]{3}$'))
);
--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inv_movement_product_fk" FOREIGN KEY ("well_id", "product_id") REFERENCES "public"."inventory_products"("well_id", "id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inv_movement_section_fk" FOREIGN KEY ("well_id", "section_id") REFERENCES "public"."wellbore_geometry_program_sections"("well_id", "id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "inv_movement_well_date_idx" ON "inventory_movements" USING btree ("well_id", "report_date", "id");
--> statement-breakpoint
CREATE INDEX "inv_movement_well_section_idx" ON "inventory_movements" USING btree ("well_id", "section_id", "product_id");
