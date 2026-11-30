import {
  type WellboreGeometryIntervalCreate,
  type WellboreGeometryIntervalUpdate,
  wellboreGeometryIntervalDataSchema,
} from "validation";
import { type DB, db, type Transaction } from "../../../db";
import { DomainError } from "../../../lib/errors/domain-error";
import { mapWellboreDatabaseError } from "../wellbore.errors";
import { requireWell, requireWritableWell } from "../wellbore.service-helpers";
import * as queries from "./wellbore-geometry-interval.query";

/** Well-scoped business operations only. Authentication and authorization are intentionally absent. */
export async function findMany(
  wellId: string,
  executor: DB | Transaction = db,
) {
  await requireWell(wellId, executor);
  return queries.findManyByWellId(wellId, executor);
}

export async function findById(
  wellId: string,
  recordId: string,
  executor: DB | Transaction = db,
) {
  const record = await queries.findByIdAndWellId(recordId, wellId, executor);
  if (record) return record;
  await requireWell(wellId, executor);
  throw new DomainError(
    "GEOMETRY_INTERVAL_NOT_FOUND",
    "Geometry interval not found in this well.",
  );
}

/** The caller applies CreateSchema; parent locks protect lifecycle state until the insert commits. */
export async function create(
  wellId: string,
  data: WellboreGeometryIntervalCreate,
  executor: DB | Transaction = db,
) {
  try {
    return await executor.transaction(async (tx) => {
      await requireWritableWell(wellId, tx);
      return queries.create(wellId, data, tx);
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "GEOMETRY_INTERVAL", "create");
  }
}

/** Row locking serializes PATCH validation; locks last until the outer transaction completes. */
export async function update(
  wellId: string,
  recordId: string,
  data: WellboreGeometryIntervalUpdate,
  executor: DB | Transaction = db,
) {
  try {
    return await executor.transaction(async (tx) => {
      await requireWritableWell(wellId, tx);
      const existing = await queries.findByIdAndWellIdForUpdate(
        recordId,
        wellId,
        tx,
      );
      if (!existing) {
        throw new DomainError(
          "GEOMETRY_INTERVAL_NOT_FOUND",
          "Geometry interval not found in this well.",
        );
      }
      // Merge editable fields only; undefined retains the old value and null explicitly clears it.
      const merged = wellboreGeometryIntervalDataSchema.safeParse(
        mergeEngineeringData(existing, data),
      );
      if (!merged.success)
        throw new DomainError(
          "INVALID_GEOMETRY_INTERVAL",
          "Invalid geometry interval engineering data.",
          { cause: merged.error },
        );
      const updated = await queries.updateByIdAndWellId(
        recordId,
        wellId,
        data,
        tx,
      );
      if (!updated)
        throw new DomainError(
          "GEOMETRY_INTERVAL_NOT_FOUND",
          "Geometry interval not found in this well.",
        );
      return updated;
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "GEOMETRY_INTERVAL", "update");
  }
}

/** Parent lifecycle guards and deletion share the same transaction. */
export async function remove(
  wellId: string,
  recordId: string,
  executor: DB | Transaction = db,
) {
  try {
    return await executor.transaction(async (tx) => {
      await requireWritableWell(wellId, tx);
      const deleted = await queries.deleteByIdAndWellId(recordId, wellId, tx);
      if (deleted) return deleted;
      throw new DomainError(
        "GEOMETRY_INTERVAL_NOT_FOUND",
        "Geometry interval not found in this well.",
      );
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "GEOMETRY_INTERVAL", "remove");
  }
}

function mergeEngineeringData(
  existing: queries.WellboreGeometryIntervalRecord,
  data: WellboreGeometryIntervalUpdate,
) {
  return {
    section_type:
      data.section_type === undefined
        ? existing.section_type
        : data.section_type,
    top_md_m: data.top_md_m === undefined ? existing.top_md_m : data.top_md_m,
    bottom_md_m:
      data.bottom_md_m === undefined ? existing.bottom_md_m : data.bottom_md_m,
    outer_diameter_inch:
      data.outer_diameter_inch === undefined
        ? existing.outer_diameter_inch
        : data.outer_diameter_inch,
    bore_diameter_inch:
      data.bore_diameter_inch === undefined
        ? existing.bore_diameter_inch
        : data.bore_diameter_inch,
    linear_weight_lb_ft:
      data.linear_weight_lb_ft === undefined
        ? existing.linear_weight_lb_ft
        : data.linear_weight_lb_ft,
    grade: data.grade === undefined ? existing.grade : data.grade,
  };
}
