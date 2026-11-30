import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, numeric, pgEnum, pgTable, text, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { mudPitRoles } from "validation";
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

export const mudPitRole = pgEnum("mud_pit_role", mudPitRoles);

export const mudPitConfigurations = pgTable("mud_pit_configurations", {
  ...id,
  well_id: uuid().notNull().references(() => wells.id),
  name: varchar({ length: 255 }).notNull(),
  description: text(),
  revision: integer().notNull(),
  supersedes_id: uuid(),
  ...timestamps,
}, (table) => [
  index("pit_config_well_created_idx").on(table.well_id, table.created_at, table.id),
  unique("pit_config_well_id_unique").on(table.well_id, table.id),
  unique("pit_config_supersedes_unique").on(table.supersedes_id),
  foreignKey({ name: "pit_config_parent_fk", columns: [table.well_id, table.supersedes_id], foreignColumns: [table.well_id, table.id] }),
  check("pit_config_name_nonblank", sql`${table.name} ~ '[^[:space:]]'`),
  check("pit_config_revision_valid", sql`(${table.revision} = 1 AND ${table.supersedes_id} IS NULL) OR (${table.revision} > 1 AND ${table.supersedes_id} IS NOT NULL AND ${table.supersedes_id} <> ${table.id})`),
]);

export const mudPitConfigurationItems = pgTable("mud_pit_configuration_items", {
  ...id,
  configuration_id: uuid().notNull(),
  position: integer().notNull(),
  name: varchar({ length: 255 }).notNull(),
  capacity_bbl: numeric({ precision: 12, scale: 3, mode: "number" }).notNull(),
  pit_role: mudPitRole().notNull(),
  volume_bbl: numeric({ precision: 12, scale: 3, mode: "number" }),
  density_pcf: numeric({ precision: 8, scale: 3, mode: "number" }),
  mud_type: varchar({ length: 255 }),
}, (table) => [
  foreignKey({ name: "pit_item_configuration_fk", columns: [table.configuration_id], foreignColumns: [mudPitConfigurations.id] }),
  unique("pit_item_position_unique").on(table.configuration_id, table.position),
  check("pit_item_position_valid", sql`${table.position} BETWEEN 1 AND 50`),
  check("pit_item_name_nonblank", sql`${table.name} ~ '[^[:space:]]'`),
  check("pit_item_capacity_valid", sql`${table.capacity_bbl} > 0 AND ${table.capacity_bbl} <> 'NaN'::numeric`),
  check("pit_item_volume_valid", sql`${table.volume_bbl} IS NULL OR (${table.volume_bbl} >= 0 AND ${table.volume_bbl} <= ${table.capacity_bbl})`),
  check("pit_item_density_valid", sql`${table.density_pcf} IS NULL OR (${table.density_pcf} > 0 AND ${table.density_pcf} <> 'NaN'::numeric)`),
  check("pit_item_mud_type_valid", sql`${table.mud_type} IS NULL OR ${table.mud_type} ~ '[^[:space:]]'`),
]);
