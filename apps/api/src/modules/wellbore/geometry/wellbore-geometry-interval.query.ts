import { and, asc, eq } from "drizzle-orm";
import type {
  WellboreGeometryIntervalCreate,
  WellboreGeometryIntervalUpdate,
} from "validation";
import { type DB, db, type Transaction } from "../../../db";
import { wellboreGeometryIntervals } from "../../../db/schema";

export type WellboreGeometryIntervalRecord =
  typeof wellboreGeometryIntervals.$inferSelect;

/**
 * Actual intervals retain nested/overlapping geometry; depth ties are broken by ID.
 * All operations accept a caller-owned transaction; database errors propagate unchanged.
 * Well scoping is a data-access safeguard, not user/tenant authorization.
 */
// Lists load the entire well into memory; future APIs must budget response size without silent truncation.
export async function findManyByWellId(
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryIntervalRecord[]> {
  return executor
    .select()
    .from(wellboreGeometryIntervals)
    .where(eq(wellboreGeometryIntervals.well_id, wellId))
    .orderBy(
      asc(wellboreGeometryIntervals.top_md_m),
      asc(wellboreGeometryIntervals.bottom_md_m),
      asc(wellboreGeometryIntervals.id),
    );
}

/** Missing records (including a mismatched well) return undefined. */
export async function findByIdAndWellId(
  recordId: string,
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryIntervalRecord | undefined> {
  const [record] = await executor
    .select()
    .from(wellboreGeometryIntervals)
    .where(
      and(
        eq(wellboreGeometryIntervals.id, recordId),
        eq(wellboreGeometryIntervals.well_id, wellId),
      ),
    )
    .limit(1);
  return record;
}

/** Hold a row lock through the caller transaction so merged PATCH validation sees the latest state. */
export async function findByIdAndWellIdForUpdate(
  recordId: string,
  wellId: string,
  executor: Transaction,
): Promise<WellboreGeometryIntervalRecord | undefined> {
  const [record] = await executor
    .select()
    .from(wellboreGeometryIntervals)
    .where(
      and(
        eq(wellboreGeometryIntervals.id, recordId),
        eq(wellboreGeometryIntervals.well_id, wellId),
      ),
    )
    .limit(1)
    .for("update");
  return record;
}

export async function create(
  wellId: string,
  data: WellboreGeometryIntervalCreate,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryIntervalRecord> {
  // Copy editable fields explicitly so ownership and database defaults cannot be overridden.
  const [record] = await executor
    .insert(wellboreGeometryIntervals)
    .values({
      section_type: data.section_type,
      top_md_m: data.top_md_m,
      bottom_md_m: data.bottom_md_m,
      outer_diameter_inch: data.outer_diameter_inch,
      bore_diameter_inch: data.bore_diameter_inch,
      linear_weight_lb_ft: data.linear_weight_lb_ft,
      grade: data.grade,
      well_id: wellId,
    })
    .returning();
  if (!record)
    throw new Error(
      "Insert did not return a wellbore-geometry-interval record.",
    );
  return record;
}

/** Missing records return undefined; merged engineering validation belongs to the service. */
export async function updateByIdAndWellId(
  recordId: string,
  wellId: string,
  data: WellboreGeometryIntervalUpdate,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryIntervalRecord | undefined> {
  // Drizzle ignores undefined values, preserves nulls, and applies the shared updated_at hook.
  const [record] = await executor
    .update(wellboreGeometryIntervals)
    .set({
      section_type: data.section_type,
      top_md_m: data.top_md_m,
      bottom_md_m: data.bottom_md_m,
      outer_diameter_inch: data.outer_diameter_inch,
      bore_diameter_inch: data.bore_diameter_inch,
      linear_weight_lb_ft: data.linear_weight_lb_ft,
      grade: data.grade,
    })
    .where(
      and(
        eq(wellboreGeometryIntervals.id, recordId),
        eq(wellboreGeometryIntervals.well_id, wellId),
      ),
    )
    .returning();
  return record;
}

/** Hard delete: these entities have no archive columns. Missing records return undefined. */
export async function deleteByIdAndWellId(
  recordId: string,
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryIntervalRecord | undefined> {
  const [record] = await executor
    .delete(wellboreGeometryIntervals)
    .where(
      and(
        eq(wellboreGeometryIntervals.id, recordId),
        eq(wellboreGeometryIntervals.well_id, wellId),
      ),
    )
    .returning();
  return record;
}
