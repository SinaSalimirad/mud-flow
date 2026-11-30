import { and, asc, desc, eq } from "drizzle-orm";
import type { InventoryMovementCreate, InventoryMovementQuery, InventoryPage, InventoryProductCreate } from "validation";
import { db, type Transaction } from "../../db";
import { inventoryMovements, inventoryProducts, wellboreGeometryProgramSections } from "../../db/schema";

export type ProductRecord = typeof inventoryProducts.$inferSelect;
export type MovementRecord = typeof inventoryMovements.$inferSelect;

export function findProducts(wellId: string, page: InventoryPage) {
  return db.select().from(inventoryProducts).where(eq(inventoryProducts.well_id, wellId))
    .orderBy(asc(inventoryProducts.code)).limit(page.page_size + 1).offset((page.page - 1) * page.page_size);
}

export async function lockProduct(wellId: string, productId: string, tx: Transaction) {
  const [record] = await tx.select().from(inventoryProducts).where(and(eq(inventoryProducts.well_id, wellId), eq(inventoryProducts.id, productId))).for("update");
  return record;
}

export async function findSection(wellId: string, sectionId: string, tx: Transaction) {
  const [record] = await tx.select().from(wellboreGeometryProgramSections).where(and(eq(wellboreGeometryProgramSections.well_id, wellId), eq(wellboreGeometryProgramSections.id, sectionId))).for("share");
  return record;
}

export async function insertProduct(wellId: string, input: InventoryProductCreate, tx: Transaction) {
  const [record] = await tx.insert(inventoryProducts).values({ ...input, well_id: wellId }).onConflictDoNothing({ target: [inventoryProducts.well_id, inventoryProducts.code] }).returning();
  return record;
}

export function findMovements(wellId: string, page: InventoryMovementQuery) {
  return db.select({ movement: inventoryMovements, product: inventoryProducts }).from(inventoryMovements)
    .innerJoin(inventoryProducts, and(eq(inventoryProducts.id, inventoryMovements.product_id), eq(inventoryProducts.well_id, inventoryMovements.well_id)))
    .where(and(eq(inventoryMovements.well_id, wellId), page.product_id ? eq(inventoryMovements.product_id, page.product_id) : undefined, page.report_date ? eq(inventoryMovements.report_date, page.report_date) : undefined))
    .orderBy(desc(inventoryMovements.report_date), desc(inventoryMovements.sequence), desc(inventoryMovements.id)).limit(page.page_size + 1).offset((page.page - 1) * page.page_size);
}

export async function findLastMovement(wellId: string, productId: string, tx: Transaction) {
  const [record] = await tx.select().from(inventoryMovements).where(and(eq(inventoryMovements.well_id, wellId), eq(inventoryMovements.product_id, productId)))
    .orderBy(desc(inventoryMovements.report_date), desc(inventoryMovements.sequence)).limit(1);
  return record;
}

type MovementInsert = Omit<InventoryMovementCreate, "expected_previous_id" | "initial_stock"> & {
  initial_stock: number;
  sequence: number;
  section_label: string | null;
};

export async function insertMovement(wellId: string, input: MovementInsert, tx: Transaction) {
  const [record] = await tx.insert(inventoryMovements).values({ ...input, well_id: wellId }).returning();
  return record;
}
