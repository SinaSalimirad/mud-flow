import { calculateFinalStock, calculateUsedCost } from "engineering";
import type { InventoryMovementCreate, InventoryMovementQuery, InventoryPage, InventoryProductCreate } from "validation";
import { db, type Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { requireWell, requireWritableWell } from "../wellbore/wellbore.service-helpers";
import * as query from "./inventory.query";

export function serializeProduct(record: query.ProductRecord) {
  return { ...record, created_at: record.created_at.toISOString() };
}

export function closing(record: query.MovementRecord) {
  const result = calculateFinalStock(record.initial_stock, record.received, record.used, record.backload);
  if (result === null) throw new Error("Persisted inventory violates stock bounds.");
  return result;
}

export function serializeMovement(record: query.MovementRecord, product: query.ProductRecord) {
  return { ...record, created_at: record.created_at.toISOString(), final_stock: closing(record), used_cost: calculateUsedCost(record), product: serializeProduct(product) };
}

export function paginate<T>(rows: T[], page: InventoryPage) {
  return { data: rows.slice(0, page.page_size), meta: { page: page.page, page_size: page.page_size, has_next: rows.length > page.page_size } };
}

export async function listProducts(wellId: string, page: InventoryPage) {
  await requireWell(wellId, db);
  const result = paginate(await query.findProducts(wellId, page), page);
  return { ...result, data: result.data.map(serializeProduct) };
}

export async function createProduct(wellId: string, input: InventoryProductCreate) {
  return db.transaction(async (tx) => {
    await requireWritableWell(wellId, tx);
    const record = await query.insertProduct(wellId, input, tx);
    if (!record) throw new DomainError("INVENTORY_CONFLICT", "Product code already exists for this well.");
    return serializeProduct(record);
  });
}

export async function listMovements(wellId: string, page: InventoryMovementQuery) {
  await requireWell(wellId, db);
  const result = paginate(await query.findMovements(wellId, page), page);
  return { ...result, data: result.data.map(({ movement, product }) => serializeMovement(movement, product)) };
}

export async function createMovement(wellId: string, input: InventoryMovementCreate) {
  return db.transaction(async (tx) => {
    await requireWritableWell(wellId, tx);
    return appendMovement(wellId, input, tx);
  });
}

export async function appendMovement(wellId: string, input: InventoryMovementCreate, tx: Transaction, checkGap?: (previousDate: string | null) => void) {
    // Shared parent locks protect lifecycle; an exclusive product lock serializes its ledger.
    const product = await query.lockProduct(wellId, input.product_id, tx);
    if (!product) throw new DomainError("INVENTORY_PRODUCT_NOT_FOUND", "Product not found for this well.");
    const previous = await query.findLastMovement(wellId, product.id, tx);
    checkGap?.(previous?.report_date ?? null);
    if ((previous?.id ?? null) !== input.expected_previous_id)
      throw new DomainError("INVENTORY_CONFLICT", "Stock history changed. Reopen the editor before recording.");
    if (previous && input.report_date < previous.report_date)
      throw new DomainError("INVENTORY_CONFLICT", "Backdated movements before the latest report date are not allowed.");
    if (previous ? input.initial_stock !== null : input.initial_stock === null)
      throw new DomainError("INVALID_INVENTORY", "Opening stock is required only for the first movement.");
    const initial = previous ? closing(previous) : input.initial_stock;
    if (initial === null || calculateFinalStock(initial, input.received, input.used, input.backload) === null)
      throw new DomainError("INVALID_INVENTORY", "Closing stock is negative or exceeds the supported range.");
    const section = input.section_id ? await query.findSection(wellId, input.section_id, tx) : undefined;
    if (input.section_id && !section)
      throw new DomainError("GEOMETRY_PROGRAM_SECTION_NOT_FOUND", "Select a program section in this well.");
    const sectionLabel = section ? `${section.planned_hole_diameter_inch} in · TD ${section.planned_section_td_m} m` : null;
    const sequence = previous && previous.report_date === input.report_date ? previous.sequence + 1 : 1;
    const { expected_previous_id: _previous, ...movement } = input;
    const record = await query.insertMovement(wellId, { ...movement, initial_stock: initial, sequence, section_label: sectionLabel }, tx);
    if (!record) throw new Error("Inventory insert returned no record.");
    return serializeMovement(record, product);
}
