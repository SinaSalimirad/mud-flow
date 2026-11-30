import { sql } from "drizzle-orm";
import {
  check,
  numeric,
  pgTable,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

/**
 * Planned geometry from Excel WBG — Wellbore Geometry Program; each record is one
 * intended drilling/casing section, independent of actual geometry intervals and
 * measured survey stations to preserve design versus operational reality.
 * All three reference a well directly, without a separate wellbore identity.
 * One linear drilling program per well is assumed. A section's starting measured
 * depth is not stored or unconditionally derived, and need not begin at zero.
 */
export const wellboreGeometryProgramSections = pgTable(
  "wellbore_geometry_program_sections",
  {
    ...id,
    well_id: uuid("well_id")
      .notNull()
      .references(() => wells.id),
    /** Intended drilled section diameter in inches, rather than an actual measurement. */
    planned_hole_diameter_inch: numeric({
      precision: 8,
      scale: 4,
      mode: "number",
    }).notNull(),
    /**
     * Intended nominal casing/liner outside diameter in inches.
     * Null means unspecified or potentially open hole, not a confirmed open-hole completion.
     */
    planned_casing_od_inch: numeric({ precision: 8, scale: 4, mode: "number" }),
    /** Intended section total depth (TD): ending measured depth in metres. */
    planned_section_td_m: numeric({
      precision: 8,
      scale: 2,
      mode: "number",
    }).notNull(),
    ...timestamps,
  },
  (table) => [
    unique("inv_program_section_well_id_unique").on(table.well_id, table.id),
    // One linear program per well: unique ending depths also index well-scoped ordered reads.
    uniqueIndex("wellbore_geometry_program_sections_well_id_td_uidx").on(
      table.well_id,
      table.planned_section_td_m,
    ),
    // PostgreSQL numeric NaN sorts above finite values, so reject it explicitly.
    check(
      "wellbore_geometry_program_sections_hole_diameter_positive",
      sql`${table.planned_hole_diameter_inch} > 0
        AND ${table.planned_hole_diameter_inch} <> 'NaN'::numeric`,
    ),
    // Conventional casing must fit inside the hole; expandable systems are outside this model.
    check(
      "wellbore_geometry_program_sections_casing_od_valid",
      sql`${table.planned_casing_od_inch} IS NULL OR (
        ${table.planned_casing_od_inch} > 0
        AND ${table.planned_casing_od_inch} < ${table.planned_hole_diameter_inch}
        AND ${table.planned_casing_od_inch} <> 'NaN'::numeric
      )`,
    ),
    check(
      "wellbore_geometry_program_sections_section_td_positive",
      sql`${table.planned_section_td_m} > 0 AND ${table.planned_section_td_m} <> 'NaN'::numeric`,
    ),
  ],
);
