CREATE TABLE "wellbore_geometry_programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"section_size_inch" numeric(8, 4) NOT NULL,
	"casing_size_inch" numeric(8, 4),
	"section_td_m" numeric(8, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wellbore_geometry_programs_section_size_positive" CHECK ("wellbore_geometry_programs"."section_size_inch" > 0
        AND "wellbore_geometry_programs"."section_size_inch" <> 'NaN'::numeric),
	CONSTRAINT "wellbore_geometry_programs_casing_size_valid" CHECK ("wellbore_geometry_programs"."casing_size_inch" IS NULL OR (
        "wellbore_geometry_programs"."casing_size_inch" > 0
        AND "wellbore_geometry_programs"."casing_size_inch" < "wellbore_geometry_programs"."section_size_inch"
        AND "wellbore_geometry_programs"."casing_size_inch" <> 'NaN'::numeric
      )),
	CONSTRAINT "wellbore_geometry_programs_section_td_positive" CHECK ("wellbore_geometry_programs"."section_td_m" > 0 AND "wellbore_geometry_programs"."section_td_m" <> 'NaN'::numeric)
);
--> statement-breakpoint
ALTER TABLE "wellbore_geometry_programs" ADD CONSTRAINT "wellbore_geometry_programs_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "wellbore_geometry_programs_well_id_section_td_m_uidx" ON "wellbore_geometry_programs" USING btree ("well_id","section_td_m");
