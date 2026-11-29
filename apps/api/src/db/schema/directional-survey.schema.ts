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

export const directionalSurveys = pgTable(
  "directional_surveys",
  {
    ...id,
    well_id: uuid("well_id")
      .notNull()
      .references(() => wells.id),
    md_m: numeric({ precision: 8, scale: 2, mode: "number" }).notNull(),
    inclination_deg: numeric({
      precision: 6,
      scale: 3,
      mode: "number",
    }).notNull(),
    azimuth_deg: numeric({ precision: 6, scale: 3, mode: "number" }).notNull(),
    ...timestamps,
  },
  (table) => [
    // Supports reading a well's survey stations in measured-depth order.
    uniqueIndex("directional_surveys_well_id_md_m_uidx").on(
      table.well_id,
      table.md_m,
    ),
    check(
      "directional_surveys_md_non_negative",
      sql`${table.md_m} >= 0 AND ${table.md_m} <> 'NaN'::numeric`,
    ),
    check(
      "directional_surveys_inclination_range",
      sql`${table.inclination_deg} BETWEEN 0 AND 180
        AND ${table.inclination_deg} <> 'NaN'::numeric`,
    ),
    check(
      "directional_surveys_azimuth_range",
      sql`${table.azimuth_deg} >= 0
        AND ${table.azimuth_deg} < 360
        AND ${table.azimuth_deg} <> 'NaN'::numeric`,
    ),
  ],
);
