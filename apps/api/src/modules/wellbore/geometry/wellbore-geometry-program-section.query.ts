import { and, asc, eq } from "drizzle-orm";
import type {
  WellboreGeometryProgramSectionCreate,
  WellboreGeometryProgramSectionUpdate,
} from "validation";
import { type DB, db, type Transaction } from "../../../db";
import { wellboreGeometryProgramSections } from "../../../db/schema";

export type WellboreGeometryProgramSectionRecord =
  typeof wellboreGeometryProgramSections.$inferSelect;

/**
 * Planned sections are returned in termination-depth order, independently of actual geometry.
 * All operations accept a caller-owned transaction; database errors propagate unchanged.
 * Well scoping is a data-access safeguard, not user/tenant authorization.
 */
// Lists load the entire well into memory; future APIs must budget response size without silent truncation.
export async function findManyByWellId(
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryProgramSectionRecord[]> {
  return executor
    .select()
    .from(wellboreGeometryProgramSections)
    .where(eq(wellboreGeometryProgramSections.well_id, wellId))
    .orderBy(asc(wellboreGeometryProgramSections.planned_section_td_m));
}

/** Missing records (including a mismatched well) return undefined. */
export async function findByIdAndWellId(
  recordId: string,
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryProgramSectionRecord | undefined> {
  const [record] = await executor
    .select()
    .from(wellboreGeometryProgramSections)
    .where(
      and(
        eq(wellboreGeometryProgramSections.id, recordId),
        eq(wellboreGeometryProgramSections.well_id, wellId),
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
): Promise<WellboreGeometryProgramSectionRecord | undefined> {
  const [record] = await executor
    .select()
    .from(wellboreGeometryProgramSections)
    .where(
      and(
        eq(wellboreGeometryProgramSections.id, recordId),
        eq(wellboreGeometryProgramSections.well_id, wellId),
      ),
    )
    .limit(1)
    .for("update");
  return record;
}

export async function create(
  wellId: string,
  data: WellboreGeometryProgramSectionCreate,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryProgramSectionRecord> {
  // Copy editable fields explicitly so ownership and database defaults cannot be overridden.
  const [record] = await executor
    .insert(wellboreGeometryProgramSections)
    .values({
      planned_hole_diameter_inch: data.planned_hole_diameter_inch,
      planned_casing_od_inch: data.planned_casing_od_inch,
      planned_section_td_m: data.planned_section_td_m,
      well_id: wellId,
    })
    .returning();
  if (!record)
    throw new Error(
      "Insert did not return a wellbore-geometry-program-section record.",
    );
  return record;
}

/** Missing records return undefined; merged engineering validation belongs to the service. */
export async function updateByIdAndWellId(
  recordId: string,
  wellId: string,
  data: WellboreGeometryProgramSectionUpdate,
  executor: DB | Transaction = db,
): Promise<WellboreGeometryProgramSectionRecord | undefined> {
  // Drizzle ignores undefined values, preserves nulls, and applies the shared updated_at hook.
  const [record] = await executor
    .update(wellboreGeometryProgramSections)
    .set({
      planned_hole_diameter_inch: data.planned_hole_diameter_inch,
      planned_casing_od_inch: data.planned_casing_od_inch,
      planned_section_td_m: data.planned_section_td_m,
    })
    .where(
      and(
        eq(wellboreGeometryProgramSections.id, recordId),
        eq(wellboreGeometryProgramSections.well_id, wellId),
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
): Promise<WellboreGeometryProgramSectionRecord | undefined> {
  const [record] = await executor
    .delete(wellboreGeometryProgramSections)
    .where(
      and(
        eq(wellboreGeometryProgramSections.id, recordId),
        eq(wellboreGeometryProgramSections.well_id, wellId),
      ),
    )
    .returning();
  return record;
}
