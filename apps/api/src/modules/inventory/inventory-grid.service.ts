import { INVENTORY_GRID_LIMIT, type InventoryGrid, type InventoryGridQuery, type InventoryGridRow, type InventoryGridSave, inventoryMovementCreateSchema } from "validation";
import { db, type Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { requireWell, requireWritableWell } from "../wellbore/wellbore.service-helpers";
import * as query from "./inventory-grid.query";
import { findSection } from "./inventory.query";
import { findProductCosts } from "./inventory-analytics.query";
import { appendMovement, closing, serializeProduct } from "./inventory.service";

export function previousCalendarDate(date: string) {
  const day = new Date(`${date}T00:00:00.000Z`);
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
}

function bounded<T>(rows: T[]) {
  if (rows.length > INVENTORY_GRID_LIMIT)
    throw new DomainError("INVALID_INVENTORY", "Daily grid exceeds 500 products; no partial grid is returned.");
  return rows;
}
function byProduct<T extends { product_id: string }>(rows: T[]) {
  return new Map(bounded(rows).map((row) => [row.product_id, row]));
}

async function readGrid(wellId: string, input: InventoryGridQuery, tx: Transaction): Promise<InventoryGrid> {
  const date = input.report_date;
  await requireWell(wellId, tx);
  if (input.section_id && !(await findSection(wellId, input.section_id, tx)))
    throw new DomainError("GEOMETRY_PROGRAM_SECTION_NOT_FOUND", "Select a section in this well.");
  const products = bounded(await query.gridProducts(wellId, tx));
  const latest = byProduct(await query.latestByProduct(wellId, tx));
  const previous = byProduct(await query.latestByProduct(wellId, tx, date));
  const first = byProduct(await query.dayBoundary(wellId, date, tx, false));
  const last = byProduct(await query.dayBoundary(wellId, date, tx, true));
  const totals = byProduct(await query.gridTotals(wellId, input, tx));
  const costsByProduct = new Map<string, InventoryGridRow["daily_costs"]>();
  if (products.length) {
    const costs = await findProductCosts(wellId, { scope: "period", from: date, to: date, page: 1, page_size: 100 }, products.map((product) => product.id), tx);
    for (const cost of costs) {
      if (cost.currency === null) continue;
      const entries = costsByProduct.get(cost.product_id) ?? [];
      entries.push({ currency: cost.currency, known_cost: cost.known_cost });
      costsByProduct.set(cost.product_id, entries);
    }
  }
  const yesterday = previousCalendarDate(date);
  const rows: InventoryGridRow[] = products.map((product) => {
    const id = product.id;
    const opening = first.get(id);
    const prior = previous.get(id);
    const newest = latest.get(id);
    const end = last.get(id);
    const sum = totals.get(id);
    const recorded = sum?.recorded_count ?? 0;
    return {
      product: serializeProduct(product),
      initial_stock: opening?.initial_stock ?? (prior ? closing(prior) : null),
      final_stock: end ? closing(end) : null,
      previous_stock_date: prior?.report_date ?? null,
      previous_day_missing: !!prior && prior.report_date !== yesterday,
      latest_id: newest?.id ?? null, latest_date: newest?.report_date ?? null,
      can_append: !newest || newest.report_date <= date,
      recorded_count: recorded,
      received: recorded ? sum?.received ?? null : null,
      used: recorded ? sum?.used ?? null : null,
      backload: recorded ? sum?.backload ?? null : null,
      daily_costs: costsByProduct.get(id) ?? [], unpriced_used_rows: sum?.unpriced_used_rows ?? 0,
      section_used: sum?.section_used ?? "0.000",
      monthly_received: sum?.monthly_received ?? "0.000", monthly_used: sum?.monthly_used ?? "0.000",
      monthly_backload: sum?.monthly_backload ?? "0.000",
      cumulative_received: sum?.cumulative_received ?? "0.000", cumulative_used: sum?.cumulative_used ?? "0.000",
      cumulative_backload: sum?.cumulative_backload ?? "0.000",
    };
  });
  return { report_date: date, section_id: input.section_id ?? null, rows };
}

export function getDailyGrid(wellId: string, input: InventoryGridQuery) {
  return db.transaction((tx) => readGrid(wellId, input, tx), { isolationLevel: "repeatable read" });
}

export function saveDailyGrid(wellId: string, input: InventoryGridSave) {
  return db.transaction(async (tx) => {
    await requireWritableWell(wellId, tx);
    const yesterday = previousCalendarDate(input.report_date);
    // Acquire product locks in a stable order for overlapping multi-row submissions.
    const entries = [...input.entries].sort((a, b) => a.product_id.localeCompare(b.product_id));
    for (const entry of entries) {
      const row = inventoryMovementCreateSchema.parse({ ...entry, report_date: input.report_date, section_id: input.section_id });
      try {
        await appendMovement(wellId, row, tx, (previousDate) => {
          if (previousDate && previousDate < yesterday && !input.acknowledge_gap)
            throw new DomainError("INVENTORY_CONFLICT", "Previous calendar day is missing. Confirm the last recorded stock before carrying it forward.");
        });
      } catch (error) {
        if (error instanceof DomainError) throw new DomainError(error.code, `Product ${entry.product_id}: ${error.message}`, { cause: error });
        throw error;
      }
    }
    return { saved_count: entries.length };
  });
}
