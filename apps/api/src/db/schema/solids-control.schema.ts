import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, numeric, pgEnum, pgTable, text, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { screenDesignationBases, solidsControlTypes } from "validation";
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

export const solidsControlType = pgEnum("solids_control_type", solidsControlTypes);
export const screenDesignationBasis = pgEnum("screen_designation_basis", screenDesignationBases);

export const solidsControlConfigurations = pgTable("solids_control_configurations", {
  ...id,
  well_id: uuid().notNull().references(() => wells.id),
  name: varchar({ length: 255 }).notNull(),
  description: text(),
  revision: integer().notNull(),
  supersedes_id: uuid(),
  ...timestamps,
}, (table) => [
  index("sce_config_well_created_idx").on(table.well_id, table.created_at, table.id),
  unique("sce_config_well_id_unique").on(table.well_id, table.id),
  unique("sce_config_supersedes_unique").on(table.supersedes_id),
  foreignKey({ name: "sce_config_parent_fk", columns: [table.well_id, table.supersedes_id], foreignColumns: [table.well_id, table.id] }),
  check("sce_config_name_nonblank", sql`${table.name} ~ '[^[:space:]]'`),
  check("sce_config_revision_valid", sql`(${table.revision} = 1 AND ${table.supersedes_id} IS NULL) OR (${table.revision} > 1 AND ${table.supersedes_id} IS NOT NULL AND ${table.supersedes_id} <> ${table.id})`),
]);

export const solidsControlConfigurationItems = pgTable("solids_control_configuration_items", {
  ...id,
  configuration_id: uuid().notNull(),
  position: integer().notNull(),
  name: varchar({ length: 255 }).notNull(),
  equipment_type: solidsControlType().notNull(),
  manufacturer: varchar({ length: 255 }),
  model: varchar({ length: 255 }),
  screen_designation: varchar({ length: 255 }),
  screen_basis: screenDesignationBasis().notNull(),
  usage: varchar({ length: 255 }),
  hours_used: numeric({ precision: 4, scale: 2, mode: "number" }),
  previous_cumulative_hours: numeric({ precision: 12, scale: 2, mode: "number" }),
}, (table) => [
  foreignKey({ name: "sce_item_configuration_fk", columns: [table.configuration_id], foreignColumns: [solidsControlConfigurations.id] }),
  unique("sce_item_position_unique").on(table.configuration_id, table.position),
  check("sce_item_position_valid", sql`${table.position} BETWEEN 1 AND 50`),
  check("sce_item_name_nonblank", sql`${table.name} ~ '[^[:space:]]'`),
  check("sce_item_screen_basis_valid", sql`${table.screen_designation} IS NOT NULL OR ${table.screen_basis} = 'unknown'`),
  check("sce_item_hours_valid", sql`${table.hours_used} IS NULL OR ${table.hours_used} BETWEEN 0 AND 24`),
  check("sce_item_previous_hours_valid", sql`${table.previous_cumulative_hours} IS NULL OR (${table.previous_cumulative_hours} >= 0 AND ${table.previous_cumulative_hours} <> 'NaN'::numeric)`),
]);
