import { sql } from "drizzle-orm";
import {
  check,
  index,
  numeric,
  pgEnum,
  pgTable,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { wellboreSectionTypes } from "validation";
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

export const wellboreSectionType = pgEnum(
  "wellbore_section_type",
  wellboreSectionTypes,
);

/**
 * Actual physical geometry from Excel WBG; each record is one conductor, casing,
 * liner, or open-hole interval for future volume/hydraulics calculations in the
 * Shared Engineering Engine. Planned sections and survey stations are independent.
 * All three reference a well directly, without a separate wellbore identity.
 * Nested casing/liner intervals may overlap; the Engineering Engine must resolve
 * the effective internal flow path rather than treating all intervals as additive.
 */
export const wellboreGeometryIntervals = pgTable(
  "wellbore_geometry_intervals",
  {
    ...id,
    well_id: uuid("well_id")
      .notNull()
      .references(() => wells.id),
    section_type: wellboreSectionType().notNull(),
    /** Starting measured depth (MD) along the wellbore, in metres. */
    top_md_m: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    /** Ending measured depth along the wellbore, in metres. */
    bottom_md_m: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    /** Nominal tubular outside diameter in inches; absent for open hole. */
    outer_diameter_inch: numeric({ precision: 8, scale: 4, mode: "number" }),
    /**
     * Tubular inside diameter or nominal drilled open-hole diameter, in inches.
     * Open-hole values do not necessarily represent caliper-measured diameter.
     */
    bore_diameter_inch: numeric({
      precision: 8,
      scale: 4,
      mode: "number",
    }).notNull(),
    /** Nominal tubular weight in lb/ft; optional for tubulars, absent for open hole. */
    linear_weight_lb_ft: numeric({ precision: 6, scale: 2, mode: "number" }),
    /** Standard or proprietary material grade; optional for tubulars, absent for open hole. */
    grade: varchar({ length: 50 }),
    ...timestamps,
  },
  (table) => [
    index("wellbore_geometry_intervals_well_id_idx").on(table.well_id),
    // PostgreSQL numeric NaN sorts above finite values, so reject it explicitly.
    check(
      "wellbore_geometry_intervals_depth_range",
      sql`${table.top_md_m} >= 0
        AND ${table.bottom_md_m} > ${table.top_md_m}
        AND ${table.bottom_md_m} <> 'NaN'::numeric`,
    ),
    check(
      "wellbore_geometry_intervals_bore_diameter_positive",
      sql`${table.bore_diameter_inch} > 0
        AND ${table.bore_diameter_inch} <> 'NaN'::numeric`,
    ),
    check(
      "wellbore_geometry_intervals_outer_diameter_exceeds_bore",
      sql`${table.outer_diameter_inch} IS NULL OR (
        ${table.outer_diameter_inch} > ${table.bore_diameter_inch}
        AND ${table.outer_diameter_inch} <> 'NaN'::numeric
      )`,
    ),
    check(
      "wellbore_geometry_intervals_weight_positive",
      sql`${table.linear_weight_lb_ft} IS NULL OR (
        ${table.linear_weight_lb_ft} > 0
        AND ${table.linear_weight_lb_ft} <> 'NaN'::numeric
      )`,
    ),
    // Open hole has no tubular properties; installed tubulars require an outside diameter.
    check(
      "wellbore_geometry_intervals_section_fields",
      sql`(
        ${table.section_type} = 'open-hole'
        AND ${table.outer_diameter_inch} IS NULL
        AND ${table.linear_weight_lb_ft} IS NULL
        AND ${table.grade} IS NULL
      ) OR (
        ${table.section_type} <> 'open-hole' AND ${table.outer_diameter_inch} IS NOT NULL
      )`,
    ),
  ],
);
