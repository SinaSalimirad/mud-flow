import { and, asc, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import type { InventoryAnalyticsQuery } from "validation";
import type { Transaction } from "../../db";
import { inventoryMovements as movements, inventoryProducts as products } from "../../db/schema";

function filter(wellId: string, input: InventoryAnalyticsQuery, through?: string) {
  const conditions = [eq(movements.well_id, wellId)];
  if (input.scope === "monthly" && input.month) {
    const start = input.month + "-01";
    conditions.push(sql`${movements.report_date} >= ${start}::date AND ${movements.report_date} < (${start}::date + interval '1 month')`);
  }
  if (input.scope === "section" && input.section_id) {
    conditions.push(input.section_id === "unassigned" ? isNull(movements.section_id) : eq(movements.section_id, input.section_id));
  }
  if (input.scope === "period" && input.from && input.to) {
    conditions.push(gte(movements.report_date, input.from), lte(movements.report_date, input.to));
  }
  if (through) conditions.push(lte(movements.report_date, through));
  return and(...conditions);
}

const count = sql<number>`count(*)::integer`;
const unpriced = sql<number>`count(*) filter (where ${movements.used} > 0 and ${movements.unit_price} is null)::integer`;
const unassigned = sql<number>`count(*) filter (where ${movements.used} > 0 and ${movements.section_id} is null)::integer`;
const knownCost = sql<string>`coalesce(sum(${movements.used} * ${movements.unit_price}), 0)::numeric(38,7)::text`;

export function findProductTotals(wellId: string, input: InventoryAnalyticsQuery, tx: Transaction, through?: string) {
  return tx.select({
    product: products,
    received: sql<string>`sum(${movements.received})::numeric(38,3)::text`,
    used: sql<string>`sum(${movements.used})::numeric(38,3)::text`,
    backload: sql<string>`sum(${movements.backload})::numeric(38,3)::text`,
    net_used: sql<string | null>`(sum(${movements.used}) * ${products.package_quantity})::numeric(38,6)::text`,
    unassigned_used: sql<string>`coalesce(sum(${movements.used}) filter (where ${movements.section_id} is null), 0)::numeric(38,3)::text`,
    movement_count: count,
    unpriced_used_rows: unpriced,
  }).from(movements)
    .innerJoin(products, and(eq(products.id, movements.product_id), eq(products.well_id, movements.well_id)))
    .where(filter(wellId, input, through)).groupBy(products.id)
    .orderBy(asc(products.code), asc(products.id)).limit(input.page_size + 1).offset((input.page - 1) * input.page_size);
}

export function findScopeCosts(wellId: string, input: InventoryAnalyticsQuery, tx: Transaction, through?: string) {
  return tx.select({ currency: movements.currency, known_cost: knownCost, movement_count: count,
    unpriced_used_rows: unpriced, unassigned_used_rows: unassigned,
  }).from(movements).where(filter(wellId, input, through)).groupBy(movements.currency).orderBy(asc(movements.currency));
}

export function findProductCosts(wellId: string, input: InventoryAnalyticsQuery, ids: string[], tx: Transaction, through?: string) {
  return tx.select({ product_id: movements.product_id, currency: movements.currency, known_cost: knownCost })
    .from(movements).where(and(filter(wellId, input, through), inArray(movements.product_id, ids)))
    .groupBy(movements.product_id, movements.currency).orderBy(asc(movements.product_id), asc(movements.currency));
}
