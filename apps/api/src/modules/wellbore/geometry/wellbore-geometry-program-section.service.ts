import {
  type WellboreGeometryProgramSectionCreate,
  type WellboreGeometryProgramSectionUpdate,
  wellboreGeometryProgramSectionDataSchema,
} from "validation";
import { type DB, db, type Transaction } from "../../../db";
import { DomainError } from "../../../lib/errors/domain-error";
import { mapWellboreDatabaseError } from "../wellbore.errors";
import { requireWell, requireWritableWell } from "../wellbore.service-helpers";
import * as queries from "./wellbore-geometry-program-section.query";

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
    "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
    "Geometry program section not found in this well.",
  );
}

/** The caller applies CreateSchema; parent locks protect lifecycle state until the insert commits. */
export async function create(
  wellId: string,
  data: WellboreGeometryProgramSectionCreate,
  executor: DB | Transaction = db,
) {
  try {
    return await executor.transaction(async (tx) => {
      await requireWritableWell(wellId, tx);
      return queries.create(wellId, data, tx);
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "GEOMETRY_PROGRAM_SECTION", "create");
  }
}

/** Row locking serializes PATCH validation; locks last until the outer transaction completes. */
export async function update(
  wellId: string,
  recordId: string,
  data: WellboreGeometryProgramSectionUpdate,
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
          "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
          "Geometry program section not found in this well.",
        );
      }
      // Merge editable fields only; undefined retains the old value and null explicitly clears it.
      const merged = wellboreGeometryProgramSectionDataSchema.safeParse({
        planned_hole_diameter_inch:
          data.planned_hole_diameter_inch ??
          existing.planned_hole_diameter_inch,
        planned_casing_od_inch:
          data.planned_casing_od_inch === undefined
            ? existing.planned_casing_od_inch
            : data.planned_casing_od_inch,
        planned_section_td_m:
          data.planned_section_td_m === undefined
            ? existing.planned_section_td_m
            : data.planned_section_td_m,
      });
      if (!merged.success)
        throw new DomainError(
          "INVALID_GEOMETRY_PROGRAM_SECTION",
          "Invalid geometry program section engineering data.",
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
          "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
          "Geometry program section not found in this well.",
        );
      return updated;
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "GEOMETRY_PROGRAM_SECTION", "update");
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
        "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
        "Geometry program section not found in this well.",
      );
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "GEOMETRY_PROGRAM_SECTION", "remove");
  }
}
