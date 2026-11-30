import {
  type WellCreate,
  type WellListQuery,
  type WellManagementListQuery,
  type WellUpdate,
  wellDataSchema,
  wellUpdateSchema,
} from "validation";
import { type DB, db, type Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { mapWellDatabaseError } from "./well.errors";
import * as query from "./well.query";
import { requireWritableProject } from "./well.service-helpers";

export async function findPage(
  input: WellListQuery,
  executor: DB | Transaction = db,
) {
  const rows = await query.findPage(input, executor);
  return {
    data: rows.slice(0, input.page_size),
    meta: {
      page: input.page,
      page_size: input.page_size,
      has_next: rows.length > input.page_size,
    },
  };
}

export async function findManagementPage(
  input: WellManagementListQuery,
  executor: DB | Transaction = db,
) {
  const rows = await query.findManagementPage(input, executor);
  return {
    data: rows.slice(0, input.page_size),
    meta: {
      page: input.page,
      page_size: input.page_size,
      has_next: rows.length > input.page_size,
    },
  };
}

export async function findById(
  wellId: string,
  executor: DB | Transaction = db,
) {
  const well = await query.findDetailsById(wellId, executor);
  if (!well) throw notFound();
  return well;
}

export async function create(
  input: WellCreate,
  executor: DB | Transaction = db,
) {
  try {
    return await executor.transaction(async (tx) => {
      await requireWritableProject(input.project_id, tx);
      return query.create(input, tx);
    });
  } catch (error) {
    throw mapWellDatabaseError(error);
  }
}

export async function update(
  wellId: string,
  input: WellUpdate,
  executor: DB | Transaction = db,
) {
  try {
    return await executor.transaction(async (tx) => {
      const existing = await requireLockedWell(wellId, tx);
      if (existing.archived_at !== null)
        throw new DomainError(
          "WELL_ARCHIVED",
          "Archived wells cannot be modified.",
        );
      const patch = wellUpdateSchema.safeParse(input);
      if (!patch.success) throw invalidWell(patch.error);
      const merged = wellDataSchema.safeParse(
        mergeWellData(existing, patch.data),
      );
      if (!merged.success) throw invalidWell(merged.error);
      // Persist supplied validated fields only; do not normalize unrelated stored names.
      const well = await query.update(wellId, patch.data, tx);
      if (!well) throw notFound();
      return well;
    });
  } catch (error) {
    throw mapWellDatabaseError(error);
  }
}

export async function archive(wellId: string, executor: DB | Transaction = db) {
  try {
    return await executor.transaction(async (tx) => {
      const existing = await requireLockedWell(wellId, tx);
      if (existing.archived_at !== null) return existing;
      const well = await query.archive(wellId, new Date(), tx);
      if (!well) throw notFound();
      return well;
    });
  } catch (error) {
    throw mapWellDatabaseError(error);
  }
}

export async function restore(wellId: string, executor: DB | Transaction = db) {
  try {
    return await executor.transaction(async (tx) => {
      const existing = await requireLockedWell(wellId, tx);
      if (existing.archived_at === null) return existing;
      const well = await query.restore(wellId, tx);
      if (!well) throw notFound();
      return well;
    });
  } catch (error) {
    throw mapWellDatabaseError(error);
  }
}

function notFound() {
  return new DomainError("WELL_NOT_FOUND", "Well not found.");
}
function invalidWell(cause: unknown) {
  return new DomainError("INVALID_WELL", "Invalid well data.", { cause });
}

async function requireLockedWell(wellId: string, tx: Transaction) {
  const parent = await query.findParentById(wellId, tx);
  if (!parent) throw notFound();
  await requireWritableProject(parent.project_id, tx);
  const well = await query.findByIdForUpdate(wellId, tx);
  if (!well || well.project_id !== parent.project_id) throw notFound();
  return well;
}

function mergeWellData(existing: query.WellRecord, data: WellUpdate) {
  return {
    name: data.name === undefined ? existing.name : data.name,
    designation:
      data.designation === undefined ? existing.designation : data.designation,
    well_type:
      data.well_type === undefined ? existing.well_type : data.well_type,
    status: data.status === undefined ? existing.status : data.status,
    spud_date:
      data.spud_date === undefined ? existing.spud_date : data.spud_date,
    rig_name: data.rig_name === undefined ? existing.rig_name : data.rig_name,
    rig_type: data.rig_type === undefined ? existing.rig_type : data.rig_type,
    water_depth:
      data.water_depth === undefined ? existing.water_depth : data.water_depth,
  };
}
