CREATE TABLE "directional_surveys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"well_id" uuid NOT NULL,
	"md_m" numeric(8, 2) NOT NULL,
	"inclination_deg" numeric(6, 3) NOT NULL,
	"azimuth_deg" numeric(6, 3) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "directional_surveys_md_non_negative" CHECK ("directional_surveys"."md_m" >= 0 AND "directional_surveys"."md_m" <> 'NaN'::numeric),
	CONSTRAINT "directional_surveys_inclination_range" CHECK ("directional_surveys"."inclination_deg" BETWEEN 0 AND 180
        AND "directional_surveys"."inclination_deg" <> 'NaN'::numeric),
	CONSTRAINT "directional_surveys_azimuth_range" CHECK ("directional_surveys"."azimuth_deg" >= 0
        AND "directional_surveys"."azimuth_deg" < 360
        AND "directional_surveys"."azimuth_deg" <> 'NaN'::numeric)
);
--> statement-breakpoint
ALTER TABLE "directional_surveys" ADD CONSTRAINT "directional_surveys_well_id_wells_id_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "directional_surveys_well_id_md_m_uidx" ON "directional_surveys" USING btree ("well_id","md_m");
