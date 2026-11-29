-- Rename existing objects without rewriting engineering values or rebuilding indexes.
-- Baseline: migrations 0000–0004; manually renamed databases need reconciliation first.
ALTER TABLE "wellbore_geometries" RENAME TO "wellbore_geometry_intervals";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_intervals" RENAME COLUMN "od_inch" TO "outer_diameter_inch";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_intervals" RENAME CONSTRAINT "wellbore_geometries_pkey" TO "wellbore_geometry_intervals_pkey";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_intervals" RENAME CONSTRAINT "wellbore_geometries_depth_range" TO "wellbore_geometry_intervals_depth_range";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_intervals" RENAME CONSTRAINT "wellbore_geometries_bore_diameter_positive" TO "wellbore_geometry_intervals_bore_diameter_positive";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_intervals" RENAME CONSTRAINT "wellbore_geometries_od_exceeds_bore" TO "wellbore_geometry_intervals_outer_diameter_exceeds_bore";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_intervals" RENAME CONSTRAINT "wellbore_geometries_weight_positive" TO "wellbore_geometry_intervals_weight_positive";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_intervals" RENAME CONSTRAINT "wellbore_geometries_section_fields" TO "wellbore_geometry_intervals_section_fields";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_intervals" RENAME CONSTRAINT "wellbore_geometries_well_id_wells_id_fk" TO "wellbore_geometry_intervals_well_id_wells_id_fk";--> statement-breakpoint
ALTER INDEX "wellbore_geometries_well_id_idx" RENAME TO "wellbore_geometry_intervals_well_id_idx";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_programs" RENAME TO "wellbore_geometry_program_sections";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" RENAME COLUMN "section_size_inch" TO "planned_hole_diameter_inch";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" RENAME COLUMN "casing_size_inch" TO "planned_casing_od_inch";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" RENAME COLUMN "section_td_m" TO "planned_section_td_m";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" RENAME CONSTRAINT "wellbore_geometry_programs_pkey" TO "wellbore_geometry_program_sections_pkey";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" RENAME CONSTRAINT "wellbore_geometry_programs_section_size_positive" TO "wellbore_geometry_program_sections_hole_diameter_positive";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" RENAME CONSTRAINT "wellbore_geometry_programs_casing_size_valid" TO "wellbore_geometry_program_sections_casing_od_valid";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" RENAME CONSTRAINT "wellbore_geometry_programs_section_td_positive" TO "wellbore_geometry_program_sections_section_td_positive";--> statement-breakpoint
ALTER TABLE "wellbore_geometry_program_sections" RENAME CONSTRAINT "wellbore_geometry_programs_well_id_wells_id_fk" TO "wellbore_geometry_program_sections_well_id_wells_id_fk";--> statement-breakpoint
ALTER INDEX "wellbore_geometry_programs_well_id_section_td_m_uidx" RENAME TO "wellbore_geometry_program_sections_well_id_td_uidx";--> statement-breakpoint
ALTER TABLE "directional_surveys" RENAME TO "wellbore_survey_stations";--> statement-breakpoint
ALTER TABLE "wellbore_survey_stations" RENAME CONSTRAINT "directional_surveys_pkey" TO "wellbore_survey_stations_pkey";--> statement-breakpoint
ALTER TABLE "wellbore_survey_stations" RENAME CONSTRAINT "directional_surveys_md_non_negative" TO "wellbore_survey_stations_md_non_negative";--> statement-breakpoint
ALTER TABLE "wellbore_survey_stations" RENAME CONSTRAINT "directional_surveys_inclination_range" TO "wellbore_survey_stations_inclination_range";--> statement-breakpoint
ALTER TABLE "wellbore_survey_stations" RENAME CONSTRAINT "directional_surveys_azimuth_range" TO "wellbore_survey_stations_azimuth_range";--> statement-breakpoint
ALTER TABLE "wellbore_survey_stations" RENAME CONSTRAINT "directional_surveys_well_id_wells_id_fk" TO "wellbore_survey_stations_well_id_wells_id_fk";--> statement-breakpoint
ALTER INDEX "directional_surveys_well_id_md_m_uidx" RENAME TO "wellbore_survey_stations_well_id_md_m_uidx";
