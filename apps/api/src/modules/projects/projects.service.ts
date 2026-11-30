import {
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectUpdate,
  projectDataSchema,
  projectUpdateSchema,
} from "validation";
import { type DB, db, type Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { mapProjectDatabaseError } from "./projects.errors";
import * as query from "./projects.query";

function notFound() {
  return new DomainError("PROJECT_NOT_FOUND", "Project not found.");
}

export async function findPage(
  input: ProjectListQuery,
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

export async function findById(id: string, executor: DB | Transaction = db) {
  const project = await query.findById(id, executor, "all");
  if (!project) throw notFound();
  return project;
}

export async function create(
  input: ProjectCreate,
  executor: DB | Transaction = db,
) {
  try {
    return await query.create(input, executor);
  } catch (error) {
    throw mapProjectDatabaseError(error);
  }
}

export async function update(
  id: string,
  input: ProjectUpdate,
  executor: DB | Transaction = db,
) {
  try {
    return await executor.transaction(async (tx) => {
      const existing = await requireLockedProject(id, tx);
      if (existing.archived_at !== null)
        throw new DomainError(
          "PROJECT_ARCHIVED",
          "Archived projects cannot be modified.",
        );

      const patch = projectUpdateSchema.safeParse(input);
      if (!patch.success)
        throw new DomainError("INVALID_PROJECT", "Invalid project data.", {
          cause: patch.error,
        });
      const merged = projectDataSchema.safeParse(
        mergeProjectData(existing, patch.data),
      );
      if (!merged.success)
        throw new DomainError("INVALID_PROJECT", "Invalid project data.", {
          cause: merged.error,
        });

      // Persist only supplied, validated fields; unrelated legacy text must not be normalized.
      const project = await query.update(id, patch.data, tx);
      if (!project) throw notFound();
      return project;
    });
  } catch (error) {
    throw mapProjectDatabaseError(error);
  }
}

export async function archive(id: string, executor: DB | Transaction = db) {
  try {
    return await executor.transaction(async (tx) => {
      const existing = await requireLockedProject(id, tx);
      if (existing.archived_at !== null) return existing;
      const project = await query.archive(id, new Date(), tx);
      if (!project) throw notFound();
      return project;
    });
  } catch (error) {
    throw mapProjectDatabaseError(error);
  }
}

export async function restore(id: string, executor: DB | Transaction = db) {
  try {
    return await executor.transaction(async (tx) => {
      const existing = await requireLockedProject(id, tx);
      if (existing.archived_at === null) return existing;
      const project = await query.restore(id, tx);
      if (!project) throw notFound();
      return project;
    });
  } catch (error) {
    throw mapProjectDatabaseError(error);
  }
}

async function requireLockedProject(id: string, tx: Transaction) {
  const project = await query.findByIdForUpdate(id, tx, "all");
  if (!project) throw notFound();
  return project;
}

function mergeProjectData(existing: query.ProjectRecord, data: ProjectUpdate) {
  return {
    name: data.name === undefined ? existing.name : data.name,
    field: data.field === undefined ? existing.field : data.field,
    description:
      data.description === undefined ? existing.description : data.description,
    status: data.status === undefined ? existing.status : data.status,
    startDate:
      data.startDate === undefined ? existing.startDate : data.startDate,
    endDate: data.endDate === undefined ? existing.endDate : data.endDate,
    currency: data.currency === undefined ? existing.currency : data.currency,
  };
}
