import { sql } from "drizzle-orm";
import {
  check,
  date,
  numeric,
  pgEnum,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { archived, id, timestamps } from "./_shared/columns";
import { projects } from "./project.schema";

export const wellDesignation = pgEnum("well_designation", [
  "exploration",
  "appraisal",
  "development",
  "injection",
  "observation",
]);
export const wellType = pgEnum("well_type", ["vertical", "directional"]);
export const wellStatus = pgEnum("well_status", [
  "ongoing",
  "active",
  "pending",
  "finished",
  "suspended",
]);
export const rigType = pgEnum("rig_type", ["onshore", "offshore"]);

export const wells = pgTable(
  "wells",
  {
    ...id,
    project_id: uuid("project_id")
      .notNull()
      .references(() => projects.id),
    name: text().notNull(),
    designation: wellDesignation().notNull(),
    well_type: wellType().notNull(),
    status: wellStatus().notNull().default("pending"),
    spud_date: date(),
    rig_name: text().notNull(),
    rig_type: rigType().notNull(),
    water_depth: numeric({ precision: 12, scale: 5, mode: "number" }),
    ...archived,
    ...timestamps,
  },
  (table) => [
    unique("wells_project_id_name_unique").on(table.project_id, table.name),
    // A recorded depth requires a known offshore rig.
    check(
      "wells_water_depth_offshore_only",
      sql`${table.water_depth} IS NULL OR ${table.rig_type} IS NOT DISTINCT FROM 'offshore'`,
    ),
    check(
      "wells_water_depth_non_negative",
      sql`${table.water_depth} >= 0 AND ${table.water_depth} <> 'NaN'::numeric`,
    ),
  ],
);
