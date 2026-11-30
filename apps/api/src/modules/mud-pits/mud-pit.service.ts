import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";
import { type MudPitConfigurationCreate, type MudPitListQuery, mudPitConfigurationCreateSchema } from "validation";
import { type DB, db, type Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { requireWell, requireWritableWell } from "../wellbore/wellbore.service-helpers";
import * as query from "./mud-pit.query";

function notFound() {
  return new DomainError("MUD_PIT_CONFIGURATION_NOT_FOUND", "Mud pit configuration not found.");
}

function revisionConflict(cause?: unknown) {
  return new DomainError("MUD_PIT_CONFIGURATION_REVISION_EXISTS", "A newer revision already exists. Reload the configuration history.", { cause });
}

function mapDatabaseError(error: unknown): unknown {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  if (cause instanceof DatabaseError && cause.code === "23505" &&
    cause.table === "mud_pit_configurations" && cause.constraint === "pit_config_supersedes_unique") {
    return revisionConflict(error);
  }
  return error;
}

function validate(input: MudPitConfigurationCreate) {
  const result = mudPitConfigurationCreateSchema.safeParse(input);
  if (!result.success) {
    throw new DomainError("INVALID_MUD_PIT_CONFIGURATION", "Invalid mud pit configuration.", { cause: result.error });
  }
  return result.data;
}

async function details(record: query.ConfigurationRecord, executor: DB | Transaction) {
  const pits = await query.findItems(record.id, executor);
  const successor = await query.findSuccessor(record.id, executor);
  return { ...record, pits, successor_id: successor?.id ?? null };
}

export async function findPage(wellId: string, input: MudPitListQuery, executor: DB | Transaction = db) {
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

async function insertSnapshot(wellId: string, input: MudPitConfigurationCreate, revision: number, supersedesId: string | null, tx: Transaction) {
  const record = await query.createConfiguration(wellId, input, revision, supersedesId, tx);
  await query.createItems(record.id, input.pits, tx);
  return details(record, tx);
}

export async function create(wellId: string, input: MudPitConfigurationCreate, executor: DB | Transaction = db) {
  const validated = validate(input);
  return executor.transaction(async (tx) => {
    await requireWritableWell(wellId, tx);
    return insertSnapshot(wellId, validated, 1, null, tx);
  });
}

export async function revise(wellId: string, configurationId: string, input: MudPitConfigurationCreate, executor: DB | Transaction = db) {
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
