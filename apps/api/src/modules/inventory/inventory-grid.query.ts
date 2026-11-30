import { and, asc, desc, eq, lt, lte, sql } from "drizzle-orm";
import { INVENTORY_GRID_LIMIT, type InventoryGridQuery } from "validation";
import type { Transaction } from "../../db";
import { inventoryMovements as movements, inventoryProducts as products } from "../../db/schema";

export function gridProducts(wellId: string, tx: Transaction) {
  return tx.select().from(products).where(eq(products.well_id, wellId))
    .orderBy(asc(products.code), asc(products.id)).limit(INVENTORY_GRID_LIMIT + 1);
}

export function latestByProduct(wellId: string, tx: Transaction, before?: string) {
  return tx.selectDistinctOn([movements.product_id]).from(movements)
    .where(and(eq(movements.well_id, wellId), before ? lt(movements.report_date, before) : undefined))
    .orderBy(asc(movements.product_id), desc(movements.report_date), desc(movements.sequence))
    .limit(INVENTORY_GRID_LIMIT + 1);
}

export function dayBoundary(wellId: string, date: string, tx: Transaction, last: boolean) {
  return tx.selectDistinctOn([movements.product_id]).from(movements)
    .where(and(eq(movements.well_id, wellId), eq(movements.report_date, date)))
    .orderBy(asc(movements.product_id), last ? desc(movements.sequence) : asc(movements.sequence))
    .limit(INVENTORY_GRID_LIMIT + 1);
}

export function gridTotals(wellId: string, input: InventoryGridQuery, tx: Transaction) {
  const date = input.report_date;
  const day = eq(movements.report_date, date);
  const month = sql`${movements.report_date} >= ${date.slice(0, 7) + "-01"}::date`;
  const section = input.section_id ? eq(movements.section_id, input.section_id) : sql`${movements.section_id} IS NULL`;
  function total(column: typeof movements.used | typeof movements.received | typeof movements.backload, condition?: ReturnType<typeof eq> | ReturnType<typeof sql>) {
    return condition
      ? sql<string>`coalesce(sum(${column}) filter (where ${condition}), 0)::numeric(38,3)::text`
      : sql<string>`coalesce(sum(${column}), 0)::numeric(38,3)::text`;
  }
  return tx.select({
    product_id: movements.product_id,
    recorded_count: sql<number>`count(*) filter (where ${day})::integer`,
    unpriced_used_rows: sql<number>`count(*) filter (where ${day} and ${movements.used} > 0 and ${movements.unit_price} is null)::integer`,
    received: total(movements.received, day),
    used: total(movements.used, day),
    backload: total(movements.backload, day),
    section_used: total(movements.used, section),
    monthly_received: total(movements.received, month),
    monthly_used: total(movements.used, month),
    monthly_backload: total(movements.backload, month),
    cumulative_received: total(movements.received),
    cumulative_used: total(movements.used),
    cumulative_backload: total(movements.backload),
  }).from(movements).where(and(eq(movements.well_id, wellId), lte(movements.report_date, date)))
    .groupBy(movements.product_id).orderBy(asc(movements.product_id)).limit(INVENTORY_GRID_LIMIT + 1);
}
