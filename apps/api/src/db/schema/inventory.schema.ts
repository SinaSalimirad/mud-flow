import { sql } from "drizzle-orm";
import { check, date, foreignKey, index, integer, numeric, pgEnum, pgTable, text, timestamp, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { inventoryOrigins, inventoryUnits } from "validation";
import { id } from "./_shared/columns";
import { wells } from "./well.schema";
import { wellboreGeometryProgramSections } from "./wellbore-geometry-program-section.schema";

export const inventoryUnit = pgEnum("inventory_unit", inventoryUnits);
export const inventoryOrigin = pgEnum("inventory_origin", inventoryOrigins);
export const inventoryProducts = pgTable("inventory_products", {
  ...id,
  well_id: uuid().notNull(),
  code: varchar({ length: 50 }).notNull(),
  name: varchar({ length: 255 }).notNull(),
  package_quantity: numeric({ precision: 12, scale: 3, mode: "number" }),
  package_unit: inventoryUnit(),
  width: numeric({ precision: 12, scale: 3, mode: "number" }),
  height: numeric({ precision: 12, scale: 3, mode: "number" }),
  sg: numeric({ precision: 8, scale: 4, mode: "number" }),
  origin: inventoryOrigin().notNull(),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  unique("inv_product_well_code_unique").on(table.well_id, table.code),
  unique("inv_product_well_id_unique").on(table.well_id, table.id),
  foreignKey({ name: "inventory_products_well_id_wells_id_fk", columns: [table.well_id], foreignColumns: [wells.id] }),

  check("inv_product_code_valid", sql`${table.code} ~ '^[A-Z0-9_-]+$'`),
  check("inv_product_name_valid", sql`${table.name} ~ '[^[:space:]]'`),
  check("inv_product_package_quantity_valid", sql`${table.package_quantity} IS NULL OR (${table.package_quantity} > 0 AND ${table.package_quantity} <> 'NaN'::numeric)`),
  check("inv_product_width_valid", sql`${table.width} IS NULL OR (${table.width} > 0 AND ${table.width} <> 'NaN'::numeric)`),
  check("inv_product_height_valid", sql`${table.height} IS NULL OR (${table.height} > 0 AND ${table.height} <> 'NaN'::numeric)`),
  check("inv_product_sg_valid", sql`${table.sg} IS NULL OR (${table.sg} > 0 AND ${table.sg} <> 'NaN'::numeric)`),
  check("inv_product_package_valid", sql`(${table.package_unit} IS NULL AND ${table.package_quantity} IS NULL AND ${table.width} IS NULL AND ${table.height} IS NULL) OR (${table.package_unit} IS NOT NULL AND ${table.package_unit} NOT IN ('m x m', 'cm x cm') AND ${table.package_quantity} IS NOT NULL AND ${table.width} IS NULL AND ${table.height} IS NULL) OR (${table.package_unit} IS NOT NULL AND ${table.package_unit} IN ('m x m', 'cm x cm') AND ${table.package_quantity} IS NULL AND ${table.width} IS NOT NULL AND ${table.height} IS NOT NULL)`),
]);

export const inventoryMovements = pgTable("inventory_movements", {
  ...id,
  well_id: uuid().notNull(),
  product_id: uuid().notNull(),
  report_date: date({ mode: "string" }).notNull(),
  sequence: integer().notNull(),
  section_id: uuid(),
  section_label: varchar({ length: 255 }),
  initial_stock: numeric({ precision: 12, scale: 3, mode: "number" }).notNull(),
  received: numeric({ precision: 12, scale: 3, mode: "number" }).notNull(),
  used: numeric({ precision: 12, scale: 3, mode: "number" }).notNull(),
  backload: numeric({ precision: 12, scale: 3, mode: "number" }).notNull(),
  unit_price: numeric({ precision: 12, scale: 4, mode: "number" }),
  currency: varchar({ length: 3 }),
  note: text(),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  unique("inv_movement_product_date_seq_unique").on(table.well_id, table.product_id, table.report_date, table.sequence),
  foreignKey({ name: "inv_movement_product_fk", columns: [table.well_id, table.product_id], foreignColumns: [inventoryProducts.well_id, inventoryProducts.id] }),
  foreignKey({ name: "inv_movement_section_fk", columns: [table.well_id, table.section_id], foreignColumns: [wellboreGeometryProgramSections.well_id, wellboreGeometryProgramSections.id] }),
  index("inv_movement_well_date_idx").on(table.well_id, table.report_date, table.id),
  index("inv_movement_well_section_idx").on(table.well_id, table.section_id, table.product_id),
  check("inv_movement_sequence_valid", sql`${table.sequence} > 0`),
  check("inv_movement_section_label_valid", sql`(${table.section_id} IS NULL AND ${table.section_label} IS NULL) OR (${table.section_id} IS NOT NULL AND ${table.section_label} IS NOT NULL AND ${table.section_label} ~ '[^[:space:]]')`),
  check("inv_movement_stock_valid", sql`${table.initial_stock} >= 0 AND ${table.initial_stock} <> 'NaN'::numeric AND ${table.received} >= 0 AND ${table.received} <> 'NaN'::numeric AND ${table.used} >= 0 AND ${table.used} <> 'NaN'::numeric AND ${table.backload} >= 0 AND ${table.backload} <> 'NaN'::numeric AND (${table.initial_stock} + ${table.received} - ${table.used} - ${table.backload}) BETWEEN 0 AND 999999999.999`),
  check("inv_movement_price_valid", sql`(${table.unit_price} IS NULL AND ${table.currency} IS NULL) OR (${table.unit_price} IS NOT NULL AND ${table.unit_price} >= 0 AND ${table.unit_price} <> 'NaN'::numeric AND ${table.currency} IS NOT NULL AND ${table.currency} ~ '^[A-Z]{3}$')`),
]);
