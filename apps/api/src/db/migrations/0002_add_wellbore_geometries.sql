CREATE TYPE "public"."wellbore_section_type" AS ENUM('conductor', 'casing', 'liner', 'open-hole');--> statement-breakpoint
CREATE TABLE "wellbore_geometries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"section_type" "wellbore_section_type" NOT NULL,
	"top_md_m" numeric(8, 2) NOT NULL,
	"bottom_md_m" numeric(8, 2) NOT NULL,
	"od_inch" numeric(8, 4),
	"bore_diameter_inch" numeric(8, 4) NOT NULL,
	"linear_weight_lb_ft" numeric(6, 2),
	"grade" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wellbore_geometries_depth_range" CHECK ("wellbore_geometries"."top_md_m" >= 0
        AND "wellbore_geometries"."bottom_md_m" > "wellbore_geometries"."top_md_m"
        AND "wellbore_geometries"."bottom_md_m" <> 'NaN'::numeric),
	CONSTRAINT "wellbore_geometries_bore_diameter_positive" CHECK ("wellbore_geometries"."bore_diameter_inch" > 0
        AND "wellbore_geometries"."bore_diameter_inch" <> 'NaN'::numeric),
	CONSTRAINT "wellbore_geometries_od_exceeds_bore" CHECK ("wellbore_geometries"."od_inch" IS NULL OR (
        "wellbore_geometries"."od_inch" > "wellbore_geometries"."bore_diameter_inch"
        AND "wellbore_geometries"."od_inch" <> 'NaN'::numeric
      )),
	CONSTRAINT "wellbore_geometries_weight_positive" CHECK ("wellbore_geometries"."linear_weight_lb_ft" IS NULL OR (
        "wellbore_geometries"."linear_weight_lb_ft" > 0
        AND "wellbore_geometries"."linear_weight_lb_ft" <> 'NaN'::numeric
      )),
	CONSTRAINT "wellbore_geometries_section_fields" CHECK ((
        "wellbore_geometries"."section_type" = 'open-hole'
        AND "wellbore_geometries"."od_inch" IS NULL
        AND "wellbore_geometries"."linear_weight_lb_ft" IS NULL
        AND "wellbore_geometries"."grade" IS NULL
      ) OR (
        "wellbore_geometries"."section_type" <> 'open-hole' AND "wellbore_geometries"."od_inch" IS NOT NULL
      ))
);
--> statement-breakpoint
ALTER TABLE "wellbore_geometries" ADD CONSTRAINT "wellbore_geometries_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wellbore_geometries_well_id_idx" ON "wellbore_geometries" USING btree ("well_id");
