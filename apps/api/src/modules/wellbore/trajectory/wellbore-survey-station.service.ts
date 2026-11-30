import {
  type WellboreSurveyStationCreate,
  type WellboreSurveyStationUpdate,
  wellboreSurveyStationDataSchema,
} from "validation";
import { type DB, db, type Transaction } from "../../../db";
import { DomainError } from "../../../lib/errors/domain-error";
import { mapWellboreDatabaseError } from "../wellbore.errors";
import { requireWell, requireWritableWell } from "../wellbore.service-helpers";
import * as queries from "./wellbore-survey-station.query";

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
    "SURVEY_STATION_NOT_FOUND",
    "Survey station not found in this well.",
  );
}

/** The caller applies CreateSchema; parent locks protect lifecycle state until the insert commits. */
export async function create(
  wellId: string,
  data: WellboreSurveyStationCreate,
  executor: DB | Transaction = db,
) {
  try {
    return await executor.transaction(async (tx) => {
      await requireWritableWell(wellId, tx);
      return queries.create(wellId, data, tx);
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "SURVEY_STATION", "create");
  }
}

/** Row locking serializes PATCH validation; locks last until the outer transaction completes. */
export async function update(
  wellId: string,
  recordId: string,
  data: WellboreSurveyStationUpdate,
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
          "SURVEY_STATION_NOT_FOUND",
          "Survey station not found in this well.",
        );
      }
      // Merge editable fields only; undefined retains the old value and null explicitly clears it.
      const merged = wellboreSurveyStationDataSchema.safeParse({
        md_m: data.md_m === undefined ? existing.md_m : data.md_m,
        inclination_deg:
          data.inclination_deg === undefined
            ? existing.inclination_deg
            : data.inclination_deg,
        azimuth_deg:
          data.azimuth_deg === undefined
            ? existing.azimuth_deg
            : data.azimuth_deg,
      });
      if (!merged.success)
        throw new DomainError(
          "INVALID_SURVEY_STATION",
          "Invalid survey station engineering data.",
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
          "SURVEY_STATION_NOT_FOUND",
          "Survey station not found in this well.",
        );
      return updated;
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "SURVEY_STATION", "update");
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
        "SURVEY_STATION_NOT_FOUND",
        "Survey station not found in this well.",
      );
    });
  } catch (error) {
    throw mapWellboreDatabaseError(error, "SURVEY_STATION", "remove");
  }
}
