import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";
import { type SolidsControlConfigurationCreate, type SolidsControlListQuery, solidsControlConfigurationCreateSchema } from "validation";
import { type DB, db, type Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { requireWell, requireWritableWell } from "../wellbore/wellbore.service-helpers";
import * as query from "./solids-control.query";

function notFound() {
  return new DomainError("SOLIDS_CONTROL_CONFIGURATION_NOT_FOUND", "Solids control configuration not found.");
}

function revisionConflict(cause?: unknown) {
  return new DomainError("SOLIDS_CONTROL_CONFIGURATION_REVISION_EXISTS", "A newer revision already exists. Reload the configuration history.", { cause });
}

function mapDatabaseError(error: unknown): unknown {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  if (cause instanceof DatabaseError && cause.code === "23505" &&
    cause.table === "solids_control_configurations" && cause.constraint === "sce_config_supersedes_unique") {
    return revisionConflict(error);
  }
  return error;
}

function validate(input: SolidsControlConfigurationCreate) {
  const result = solidsControlConfigurationCreateSchema.safeParse(input);
  if (!result.success) {
    throw new DomainError("INVALID_SOLIDS_CONTROL_CONFIGURATION", "Invalid solids control configuration.", { cause: result.error });
  }
  return result.data;
}

async function details(record: query.ConfigurationRecord, executor: DB | Transaction) {
  const equipment = await query.findItems(record.id, executor);
  const successor = await query.findSuccessor(record.id, executor);
  return { ...record, equipment, successor_id: successor?.id ?? null };
}

export async function findPage(wellId: string, input: SolidsControlListQuery, executor: DB | Transaction = db) {
  await requireWell(wellId, executor);
  const records = await query.findPage(wellId, input, executor);
  return {
    data: records.slice(0, input.page_size),
    meta: { page: input.page, page_size: input.page_size, has_next: records.length > input.page_size },
  };
}

export async function findById(wellId: string, configurationId: string, executor: DB | Transaction = db) {
  await requireWell(wellId, executor);
  const record = await query.findById(wellId, configurationId, executor);
  if (!record) throw notFound();
  return details(record, executor);
}

async function insertSnapshot(wellId: string, input: SolidsControlConfigurationCreate, revision: number, supersedesId: string | null, tx: Transaction) {
  const record = await query.createConfiguration(wellId, input, revision, supersedesId, tx);
  await query.createItems(record.id, input.equipment, tx);
  return details(record, tx);
}

export async function create(wellId: string, input: SolidsControlConfigurationCreate, executor: DB | Transaction = db) {
  const validated = validate(input);
  return executor.transaction(async (tx) => {
    await requireWritableWell(wellId, tx);
    return insertSnapshot(wellId, validated, 1, null, tx);
  });
}

export async function revise(wellId: string, configurationId: string, input: SolidsControlConfigurationCreate, executor: DB | Transaction = db) {
  const validated = validate(input);
  try {
    return await executor.transaction(async (tx) => {
      await requireWritableWell(wellId, tx);
      const previous = await query.findByIdForUpdate(wellId, configurationId, tx);
      if (!previous) throw notFound();
      if (await query.findSuccessor(previous.id, tx)) throw revisionConflict();
      return insertSnapshot(wellId, validated, previous.revision + 1, previous.id, tx);
    });
  } catch (error) {
    throw mapDatabaseError(error);
  }
}
