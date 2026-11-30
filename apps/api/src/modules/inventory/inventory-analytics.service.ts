import type { InventoryAnalyticsQuery } from "validation";
import { db, type Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { requireWell } from "../wellbore/wellbore.service-helpers";
import * as query from "./inventory-analytics.query";
import { paginate, serializeProduct } from "./inventory.service";
import { and, eq } from "drizzle-orm";
import { wellboreGeometryProgramSections } from "../../db/schema";

export async function consumptionAnalytics(wellId: string, input: InventoryAnalyticsQuery) {
  return db.transaction(async (tx) => {
    await requireWell(wellId, tx);
    if (input.scope === "section" && input.section_id && input.section_id !== "unassigned") {
      const [section] = await tx.select({ id: wellboreGeometryProgramSections.id }).from(wellboreGeometryProgramSections)
        .where(and(eq(wellboreGeometryProgramSections.well_id, wellId), eq(wellboreGeometryProgramSections.id, input.section_id))).limit(1);
      if (!section) throw new DomainError("GEOMETRY_PROGRAM_SECTION_NOT_FOUND", "Program section not found in this well.");
    }
    return aggregateConsumption(wellId, input, tx);
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}

export async function costSummary(wellId: string, from: string, to: string) {
  return db.transaction(async (tx) => {
    await requireWell(wellId, tx);
    const scope = await query.findScopeCosts(wellId, { scope: "period", from, to, page: 1, page_size: 20 }, tx);
    return { from, to, unpriced_used_rows: scope.reduce((sum, row) => sum + row.unpriced_used_rows, 0), costs: scope.flatMap((row) => row.currency === null ? [] : [{ currency: row.currency, known_cost: row.known_cost }]) };
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}

export async function aggregateConsumption(wellId: string, input: InventoryAnalyticsQuery, tx: Transaction, through?: string) {
    const result = paginate(await query.findProductTotals(wellId, input, tx, through), input);
    const scope = await query.findScopeCosts(wellId, input, tx, through);
    const pageCosts = result.data.length ? await query.findProductCosts(wellId, input, result.data.map((row) => row.product.id), tx, through) : [];
    return {
      data: result.data.map((row) => ({
        ...row, product: serializeProduct(row.product),
        costs: pageCosts.flatMap((cost) => cost.product_id === row.product.id && cost.currency !== null ? [{ currency: cost.currency, known_cost: cost.known_cost }] : []),
      })),
      meta: result.meta,
      summary: {
        movement_count: scope.reduce((sum, row) => sum + row.movement_count, 0),
        unpriced_used_rows: scope.reduce((sum, row) => sum + row.unpriced_used_rows, 0),
        unassigned_used_rows: scope.reduce((sum, row) => sum + row.unassigned_used_rows, 0),
        costs: scope.flatMap((row) => row.currency === null ? [] : [{ currency: row.currency, known_cost: row.known_cost }]),
      },
    };
}
