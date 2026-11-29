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

export const wellboreGeometryPrograms = pgTable(
  "wellbore_geometry_programs",
  {
    ...id,
    well_id: uuid("well_id")
      .notNull()
      .references(() => wells.id),
    section_size_inch: numeric({
      precision: 8,
      scale: 4,
      mode: "number",
    }).notNull(),
    casing_size_inch: numeric({ precision: 8, scale: 4, mode: "number" }),
    section_td_m: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    ...timestamps,
  },
  (table) => [
    // Supports reading a well's planned sections in termination-depth order.
    uniqueIndex("wellbore_geometry_programs_well_id_section_td_m_uidx").on(
      table.well_id,
      table.section_td_m,
    ),
    check(
      "wellbore_geometry_programs_section_size_positive",
      sql`${table.section_size_inch} > 0
        AND ${table.section_size_inch} <> 'NaN'::numeric`,
    ),
    check(
      "wellbore_geometry_programs_casing_size_valid",
      sql`${table.casing_size_inch} IS NULL OR (
        ${table.casing_size_inch} > 0
        AND ${table.casing_size_inch} < ${table.section_size_inch}
        AND ${table.casing_size_inch} <> 'NaN'::numeric
      )`,
    ),
    check(
      "wellbore_geometry_programs_section_td_positive",
      sql`${table.section_td_m} > 0 AND ${table.section_td_m} <> 'NaN'::numeric`,
    ),
  ],
);
