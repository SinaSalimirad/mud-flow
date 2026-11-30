import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, numeric, pgEnum, pgTable, text, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { pumpOperatingStates, pumpTypes } from "validation";
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

export const pumpType = pgEnum("mud_pump_type", pumpTypes);
export const pumpOperatingState = pgEnum("mud_pump_operating_state", pumpOperatingStates);

export const pumpConfigurations = pgTable("pump_configurations", {
  ...id,
  well_id: uuid().notNull().references(() => wells.id),
  name: varchar({ length: 255 }).notNull(),
  description: text(),
  standpipe_pressure_psi: numeric({ precision: 10, scale: 2, mode: "number" }),
  revision: integer().notNull(),
  supersedes_id: uuid(),
  ...timestamps,
}, (table) => [
  index("pump_config_well_created_idx").on(table.well_id, table.created_at, table.id),
  unique("pump_config_well_id_unique").on(table.well_id, table.id),
  unique("pump_config_supersedes_unique").on(table.supersedes_id),
  foreignKey({ name: "pump_config_parent_fk", columns: [table.well_id, table.supersedes_id], foreignColumns: [table.well_id, table.id] }),
  check("pump_config_name_nonblank", sql`${table.name} ~ '[^[:space:]]'`),
  check("pump_config_revision_valid", sql`(${table.revision} = 1 AND ${table.supersedes_id} IS NULL) OR (${table.revision} > 1 AND ${table.supersedes_id} IS NOT NULL AND ${table.supersedes_id} <> ${table.id})`),
  check("pump_config_pressure_valid", sql`${table.standpipe_pressure_psi} IS NULL OR (${table.standpipe_pressure_psi} >= 0 AND ${table.standpipe_pressure_psi} <> 'NaN'::numeric)`),
]);

export const pumpConfigurationItems = pgTable("pump_configuration_items", {
  ...id,
  configuration_id: uuid().notNull(),
  position: integer().notNull(),
  name: varchar({ length: 255 }).notNull(),
  model: varchar({ length: 255 }).notNull(),
  pump_type: pumpType().notNull(),
  stroke_length_inch: numeric({ precision: 8, scale: 4, mode: "number" }).notNull(),
  liner_diameter_inch: numeric({ precision: 8, scale: 4, mode: "number" }).notNull(),
  rod_diameter_inch: numeric({ precision: 8, scale: 4, mode: "number" }),
  efficiency_pct: numeric({ precision: 5, scale: 2, mode: "number" }).notNull(),
  operating_state: pumpOperatingState().notNull(),
  strokes_per_minute: numeric({ precision: 8, scale: 2, mode: "number" }),
  measured_output_gal_per_stroke: numeric({ precision: 10, scale: 6, mode: "number" }),
}, (table) => [
  foreignKey({ name: "pump_item_configuration_fk", columns: [table.configuration_id], foreignColumns: [pumpConfigurations.id] }),
  unique("pump_item_position_unique").on(table.configuration_id, table.position),
  check("pump_item_position_valid", sql`${table.position} BETWEEN 1 AND 50`),
  check("pump_item_name_nonblank", sql`${table.name} ~ '[^[:space:]]' AND ${table.model} ~ '[^[:space:]]'`),
  check("pump_item_stroke_valid", sql`${table.stroke_length_inch} > 0 AND ${table.stroke_length_inch} <> 'NaN'::numeric`),
  check("pump_item_liner_valid", sql`${table.liner_diameter_inch} > 0 AND ${table.liner_diameter_inch} <> 'NaN'::numeric`),
  check("pump_item_rod_valid", sql`${table.rod_diameter_inch} IS NULL OR (${table.pump_type} = 'duplex' AND ${table.rod_diameter_inch} > 0 AND ${table.rod_diameter_inch} < ${table.liner_diameter_inch})`),
  check("pump_item_efficiency_valid", sql`${table.efficiency_pct} BETWEEN 0 AND 100`),
  check("pump_item_spm_valid", sql`(${table.operating_state} = 'running' AND ${table.strokes_per_minute} IS NOT NULL AND ${table.strokes_per_minute} > 0 AND ${table.strokes_per_minute} <> 'NaN'::numeric) OR (${table.operating_state} = 'stopped' AND ${table.strokes_per_minute} IS NOT NULL AND ${table.strokes_per_minute} = 0) OR (${table.operating_state} = 'unknown' AND ${table.strokes_per_minute} IS NULL)`),
  check("pump_item_measured_valid", sql`${table.measured_output_gal_per_stroke} IS NULL OR (${table.measured_output_gal_per_stroke} > 0 AND ${table.measured_output_gal_per_stroke} <> 'NaN'::numeric)`),
]);
