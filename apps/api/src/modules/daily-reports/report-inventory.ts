import { and, asc, desc, eq, lte } from "drizzle-orm";
import type { InventoryAnalyticsQuery, InventoryAnalyticsResponse } from "validation";
import type { Transaction } from "../../db";
import { inventoryMovements as movements, inventoryProducts as products } from "../../db/schema";
import { DomainError } from "../../lib/errors/domain-error";
import { aggregateConsumption } from "../inventory/inventory-analytics.service";
import { serializeMovement } from "../inventory/inventory.service";

const MAX_ROWS = 500;
function withinLimit<T>(rows: T[], label: string) {
  if (rows.length > MAX_ROWS) throw new DomainError("INVALID_DAILY_REPORT", `${label} exceeds 500 rows; no truncated report is saved.`);
  return rows;
}

async function aggregate(wellId: string, input: Omit<InventoryAnalyticsQuery, "page" | "page_size">, date: string, tx: Transaction): Promise<InventoryAnalyticsResponse> {
  const first = await aggregateConsumption(wellId, { ...input, page: 1, page_size: 100 }, tx, date);
  const rows = [...first.data];
  let next = first.meta.has_next;
  for (let page = 2; next && page <= 5; page++) {
    const result = await aggregateConsumption(wellId, { ...input, page, page_size: 100 }, tx, date);
    rows.push(...result.data);
    next = result.meta.has_next;
  }
  if (next) throw new DomainError("INVALID_DAILY_REPORT", "Inventory aggregation exceeds 500 products; no truncated report is saved.");
  return { data: rows, summary: first.summary, meta: { page: 1, page_size: Math.max(1, rows.length), has_next: false } };
}

export async function captureInventory(wellId: string, date: string, sectionId: string | null, tx: Transaction) {
  const join = and(eq(products.id, movements.product_id), eq(products.well_id, movements.well_id));
  const day = await tx.select({ movement: movements, product: products }).from(movements).innerJoin(products, join)
    .where(and(eq(movements.well_id, wellId), eq(movements.report_date, date)))
    .orderBy(asc(products.code), asc(movements.sequence), asc(movements.id)).limit(MAX_ROWS + 1);
  // DISTINCT ON picks the last recorded stock at or before the report date, not today's latest stock.
  const closing = await tx.selectDistinctOn([movements.product_id], { movement: movements, product: products })
    .from(movements).innerJoin(products, join)
    .where(and(eq(movements.well_id, wellId), lte(movements.report_date, date)))
    .orderBy(asc(movements.product_id), desc(movements.report_date), desc(movements.sequence)).limit(MAX_ROWS + 1);
  return {
    movements: withinLimit(day, "Daily movements").map((row) => serializeMovement(row.movement, row.product)),
    closing_stock: withinLimit(closing, "Closing stock").map((row) => serializeMovement(row.movement, row.product)),
    daily: await aggregate(wellId, { scope: "period", from: date, to: date }, date, tx),
    monthly: await aggregate(wellId, { scope: "monthly", month: date.slice(0, 7) }, date, tx),
    section_consumption: sectionId ? await aggregate(wellId, { scope: "section", section_id: sectionId }, date, tx) : null,
    cumulative: await aggregate(wellId, { scope: "total" }, date, tx),
  };
}
