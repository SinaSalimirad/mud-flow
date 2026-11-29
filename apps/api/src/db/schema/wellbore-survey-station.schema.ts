import { sql } from "drizzle-orm";
import {
  check,
  numeric,
  pgTable,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

/**
 * Measured directional survey from Excel Incl; each record is one station for
 * future trajectory calculations in the Shared Engineering Engine. Stations are
 * independent of actual geometry and planned sections. All three reference a well
 * directly, without a separate wellbore identity. One trajectory per well is
 * assumed; stations are ordered by measured depth and need not start at zero.
 * The north reference is not inferred.
 */
export const wellboreSurveyStations = pgTable(
  "wellbore_survey_stations",
  {
    ...id,
    well_id: uuid("well_id")
      .notNull()
      .references(() => wells.id),
    /** Distance along the wellbore from the applicable depth reference datum, in metres. */
    md_m: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    /** Angle from downward vertical: 0° down, 90° horizontal, 180° up. */
    inclination_deg: numeric({
      precision: 6,
      scale: 3,
      mode: "number",
    }).notNull(),
    /**
     * Clockwise horizontal direction in degrees in [0, 360), relative to the
     * applicable north reference; true, magnetic, or grid north is not specified here.
     */
    azimuth_deg: numeric({ precision: 6, scale: 3, mode: "number" }).notNull(),
    ...timestamps,
  },
  (table) => [
    // One trajectory per well: unique depths also index well-scoped ordered reads.
    uniqueIndex("wellbore_survey_stations_well_id_md_m_uidx").on(
      table.well_id,
      table.md_m,
    ),
    // PostgreSQL numeric NaN sorts above finite values, so reject it explicitly.
    check(
      "wellbore_survey_stations_md_non_negative",
      sql`${table.md_m} >= 0 AND ${table.md_m} <> 'NaN'::numeric`,
    ),
    // Upward-directed trajectories can exceed 90° inclination.
    check(
      "wellbore_survey_stations_inclination_range",
      sql`${table.inclination_deg} BETWEEN 0 AND 180
        AND ${table.inclination_deg} <> 'NaN'::numeric`,
    ),
    // 360° duplicates 0°; store only the canonical direction.
    check(
      "wellbore_survey_stations_azimuth_range",
      sql`${table.azimuth_deg} >= 0
        AND ${table.azimuth_deg} < 360
        AND ${table.azimuth_deg} <> 'NaN'::numeric`,
    ),
  ],
);
