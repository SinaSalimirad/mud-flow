import { and, asc, eq } from "drizzle-orm";
import type {
  WellboreSurveyStationCreate,
  WellboreSurveyStationUpdate,
} from "validation";
import { type DB, db, type Transaction } from "../../../db";
import { wellboreSurveyStations } from "../../../db/schema";

export type WellboreSurveyStationRecord =
  typeof wellboreSurveyStations.$inferSelect;

/**
 * Survey stations are returned in measured-depth order, including zero-depth stations.
 * All operations accept a caller-owned transaction; database errors propagate unchanged.
 * Well scoping is a data-access safeguard, not user/tenant authorization.
 */
// Lists load the entire well into memory; future APIs must budget response size without silent truncation.
export async function findManyByWellId(
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellboreSurveyStationRecord[]> {
  return executor
    .select()
    .from(wellboreSurveyStations)
    .where(eq(wellboreSurveyStations.well_id, wellId))
    .orderBy(asc(wellboreSurveyStations.md_m));
}

/** Missing records (including a mismatched well) return undefined. */
export async function findByIdAndWellId(
  recordId: string,
  wellId: string,
  executor: DB | Transaction = db,
): Promise<WellboreSurveyStationRecord | undefined> {
  const [record] = await executor
    .select()
    .from(wellboreSurveyStations)
    .where(
      and(
        eq(wellboreSurveyStations.id, recordId),
        eq(wellboreSurveyStations.well_id, wellId),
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
): Promise<WellboreSurveyStationRecord | undefined> {
  const [record] = await executor
    .select()
    .from(wellboreSurveyStations)
    .where(
      and(
        eq(wellboreSurveyStations.id, recordId),
        eq(wellboreSurveyStations.well_id, wellId),
      ),
    )
    .limit(1)
    .for("update");
  return record;
}

export async function create(
  wellId: string,
  data: WellboreSurveyStationCreate,
  executor: DB | Transaction = db,
): Promise<WellboreSurveyStationRecord> {
  // Copy editable fields explicitly so ownership and database defaults cannot be overridden.
  const [record] = await executor
    .insert(wellboreSurveyStations)
    .values({
      md_m: data.md_m,
      inclination_deg: data.inclination_deg,
      azimuth_deg: data.azimuth_deg,
      well_id: wellId,
    })
    .returning();
  if (!record)
    throw new Error("Insert did not return a wellbore-survey-station record.");
  return record;
}

/** Missing records return undefined; merged engineering validation belongs to the service. */
export async function updateByIdAndWellId(
  recordId: string,
  wellId: string,
  data: WellboreSurveyStationUpdate,
  executor: DB | Transaction = db,
): Promise<WellboreSurveyStationRecord | undefined> {
  // Drizzle ignores undefined values, preserves nulls, and applies the shared updated_at hook.
  const [record] = await executor
    .update(wellboreSurveyStations)
    .set({
      md_m: data.md_m,
      inclination_deg: data.inclination_deg,
      azimuth_deg: data.azimuth_deg,
    })
    .where(
      and(
        eq(wellboreSurveyStations.id, recordId),
        eq(wellboreSurveyStations.well_id, wellId),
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
): Promise<WellboreSurveyStationRecord | undefined> {
  const [record] = await executor
    .delete(wellboreSurveyStations)
    .where(
      and(
        eq(wellboreSurveyStations.id, recordId),
        eq(wellboreSurveyStations.well_id, wellId),
      ),
    )
    .returning();
  return record;
}
