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
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

export const wellboreSectionType = pgEnum("wellbore_section_type", [
  "conductor",
  "casing",
  "liner",
  "open-hole",
]);

export const wellboreGeometries = pgTable(
  "wellbore_geometries",
  {
    ...id,
    well_id: uuid("well_id")
      .notNull()
      .references(() => wells.id),
    section_type: wellboreSectionType().notNull(),
    top_md_m: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    bottom_md_m: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    od_inch: numeric({ precision: 8, scale: 4, mode: "number" }),
    // The tubular inside diameter or the drilled diameter for open hole.
    bore_diameter_inch: numeric({
      precision: 8,
      scale: 4,
      mode: "number",
    }).notNull(),
    linear_weight_lb_ft: numeric({ precision: 6, scale: 2, mode: "number" }),
    grade: varchar({ length: 50 }),
    ...timestamps,
  },
  (table) => [
    index("wellbore_geometries_well_id_idx").on(table.well_id),
    // PostgreSQL orders numeric NaN above finite numbers.
    check(
      "wellbore_geometries_depth_range",
      sql`${table.top_md_m} >= 0
        AND ${table.bottom_md_m} > ${table.top_md_m}
        AND ${table.bottom_md_m} <> 'NaN'::numeric`,
    ),
    check(
      "wellbore_geometries_bore_diameter_positive",
      sql`${table.bore_diameter_inch} > 0
        AND ${table.bore_diameter_inch} <> 'NaN'::numeric`,
    ),
    check(
      "wellbore_geometries_od_exceeds_bore",
      sql`${table.od_inch} IS NULL OR (
        ${table.od_inch} > ${table.bore_diameter_inch}
        AND ${table.od_inch} <> 'NaN'::numeric
      )`,
    ),
    check(
      "wellbore_geometries_weight_positive",
      sql`${table.linear_weight_lb_ft} IS NULL OR (
        ${table.linear_weight_lb_ft} > 0
        AND ${table.linear_weight_lb_ft} <> 'NaN'::numeric
      )`,
    ),
    check(
      "wellbore_geometries_section_fields",
      sql`(
        ${table.section_type} = 'open-hole'
        AND ${table.od_inch} IS NULL
        AND ${table.linear_weight_lb_ft} IS NULL
        AND ${table.grade} IS NULL
      ) OR (
        ${table.section_type} <> 'open-hole' AND ${table.od_inch} IS NOT NULL
      )`,
    ),
  ],
);
