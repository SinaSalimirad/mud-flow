import { sql } from "drizzle-orm";
import {
  check, foreignKey, index, integer, boolean, numeric, pgEnum, pgTable,
  text, unique, uuid, varchar,
} from "drizzle-orm/pg-core";
import { drillStringGeometryModes, drillStringLengthModes, drillStringToolTypes } from "validation";
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

export const drillStringToolType = pgEnum("drill_string_tool_type", drillStringToolTypes);
export const drillStringLengthMode = pgEnum("drill_string_length_mode", drillStringLengthModes);
export const drillStringGeometryMode = pgEnum("drill_string_geometry_mode", drillStringGeometryModes);

// Each persisted configuration is a historical snapshot. New revisions never mutate it.
export const drillStringConfigurations = pgTable("drill_string_configurations", {
  ...id,
  well_id: uuid("well_id").notNull().references(() => wells.id),
  name: varchar({ length: 255 }).notNull(),
  description: text(),
  reference_length_m: numeric({ precision: 10, scale: 2, mode: "number" }),
  downhole_pressure_loss_psi: numeric({ precision: 12, scale: 2, mode: "number" }),
  revision: integer().notNull(),
  supersedes_id: uuid(),
  ...timestamps,
}, (table) => [
  index("ds_config_well_created_idx").on(table.well_id, table.created_at, table.id),
  unique("ds_config_well_id_unique").on(table.well_id, table.id),
  unique("ds_config_supersedes_unique").on(table.supersedes_id),
  foreignKey({ name: "ds_config_parent_fk", columns: [table.well_id, table.supersedes_id], foreignColumns: [table.well_id, table.id] }),
  check("ds_config_name_nonblank", sql`${table.name} ~ '[^[:space:]]'`),
  check("ds_config_revision_valid", sql`(${table.revision} = 1 AND ${table.supersedes_id} IS NULL) OR (${table.revision} > 1 AND ${table.supersedes_id} IS NOT NULL AND ${table.supersedes_id} <> ${table.id})`),
  check("ds_config_length_valid", sql`${table.reference_length_m} IS NULL OR (${table.reference_length_m} >= 0 AND ${table.reference_length_m} <> 'NaN'::numeric)`),
  check("ds_config_pressure_valid", sql`${table.downhole_pressure_loss_psi} IS NULL OR (${table.downhole_pressure_loss_psi} >= 0 AND ${table.downhole_pressure_loss_psi} <> 'NaN'::numeric)`),
]);

export const drillStringComponents = pgTable("drill_string_components", {
  ...id,
  configuration_id: uuid().notNull(),
  position: integer().notNull(),
  name: varchar({ length: 255 }).notNull(),
  tool_type: drillStringToolType().notNull(),
  is_bha: boolean().notNull(),
  length_mode: drillStringLengthMode().notNull(),
  length_m: numeric({ precision: 10, scale: 2, mode: "number" }),
  geometry_mode: drillStringGeometryMode().notNull(),
  outer_diameter_inch: numeric({ precision: 10, scale: 6, mode: "number" }),
  inner_diameter_inch: numeric({ precision: 10, scale: 6, mode: "number" }),
}, (table) => [
  foreignKey({ name: "ds_component_configuration_fk", columns: [table.configuration_id], foreignColumns: [drillStringConfigurations.id] }),
  unique("ds_component_position_unique").on(table.configuration_id, table.position),
  check("ds_component_position_valid", sql`${table.position} BETWEEN 1 AND 200`),
  check("ds_component_name_nonblank", sql`${table.name} ~ '[^[:space:]]'`),
  check("ds_component_length_valid", sql`(${table.length_mode} = 'fixed' AND ${table.length_m} IS NOT NULL AND ${table.length_m} >= 0 AND ${table.length_m} <> 'NaN'::numeric) OR (${table.length_mode} = 'remainder' AND ${table.position} = 1 AND ${table.length_m} IS NULL)`),
  check("ds_component_od_valid", sql`${table.outer_diameter_inch} IS NULL OR (${table.outer_diameter_inch} > 0 AND ${table.outer_diameter_inch} <> 'NaN'::numeric)`),
  check("ds_component_id_valid", sql`${table.inner_diameter_inch} IS NULL OR (${table.inner_diameter_inch} >= 0 AND ${table.inner_diameter_inch} <> 'NaN'::numeric)`),
  check("ds_component_diameters_valid", sql`${table.outer_diameter_inch} IS NULL OR ${table.inner_diameter_inch} IS NULL OR ${table.outer_diameter_inch} > ${table.inner_diameter_inch}`),
  check("ds_component_geometry_valid", sql`${table.geometry_mode} <> 'uniform-tubular' OR (${table.outer_diameter_inch} IS NOT NULL AND ${table.inner_diameter_inch} IS NOT NULL)`),
]);

export const drillStringBitDetails = pgTable("drill_string_bit_details", {
  ...id,
  configuration_id: uuid().notNull(),
  bit_type: varchar({ length: 255 }),
  bit_size_inch: numeric({ precision: 10, scale: 6, mode: "number" }),
  manufacturer: varchar({ length: 255 }),
  known_tfa_in2: numeric({ precision: 12, scale: 6, mode: "number" }),
}, (table) => [
  foreignKey({ name: "ds_bit_configuration_fk", columns: [table.configuration_id], foreignColumns: [drillStringConfigurations.id] }),
  unique("ds_bit_configuration_unique").on(table.configuration_id),
  check("ds_bit_type_nonblank", sql`${table.bit_type} IS NULL OR ${table.bit_type} ~ '[^[:space:]]'`),
  check("ds_bit_manufacturer_nonblank", sql`${table.manufacturer} IS NULL OR ${table.manufacturer} ~ '[^[:space:]]'`),
  check("ds_bit_size_valid", sql`${table.bit_size_inch} IS NULL OR (${table.bit_size_inch} > 0 AND ${table.bit_size_inch} <> 'NaN'::numeric)`),
  check("ds_bit_tfa_valid", sql`${table.known_tfa_in2} IS NULL OR (${table.known_tfa_in2} > 0 AND ${table.known_tfa_in2} <> 'NaN'::numeric)`),
]);

export const drillStringBitNozzles = pgTable("drill_string_bit_nozzles", {
  ...id,
  bit_id: uuid().notNull(),
  size_32nd_inch: integer().notNull(),
  quantity: integer().notNull(),
}, (table) => [
  foreignKey({ name: "ds_nozzle_bit_fk", columns: [table.bit_id], foreignColumns: [drillStringBitDetails.id] }),
  unique("ds_nozzle_size_unique").on(table.bit_id, table.size_32nd_inch),
  check("ds_nozzle_size_valid", sql`${table.size_32nd_inch} BETWEEN 1 AND 256`),
  check("ds_nozzle_quantity_valid", sql`${table.quantity} BETWEEN 1 AND 100`),
]);
