import {
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectUpdate,
  projectDataSchema,
} from "validation";
import { db } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import * as query from "./projects.query";

function notFound() {
  return new DomainError("PROJECT_NOT_FOUND", "Project not found.");
}

export async function findPage(input: ProjectListQuery) {
  const rows = await query.findPage(input);
  return {
    data: rows.slice(0, input.page_size),
    meta: {
      page: input.page,
      page_size: input.page_size,
      has_next: rows.length > input.page_size,
    },
  };
}

export async function findById(id: string) {
  const project = await query.findById(id);
  if (!project) throw notFound();
  return project;
}

export async function create(input: ProjectCreate) {
  const project = await query.create(input);
  if (!project) throw new Error("Project creation returned no record.");
  return project;
}

export async function update(id: string, input: ProjectUpdate) {
  return db.transaction(async (tx) => {
    const existing = await query.findByIdForUpdate(id, tx);
    if (!existing) throw notFound();

    // Dates must be checked against the latest persisted counterpart.
    const merged = projectDataSchema.safeParse({
      name: existing.name,
      field: existing.field,
      description: existing.description,
      status: existing.status,
      startDate: existing.startDate,
      endDate: existing.endDate,
      currency: existing.currency,
      ...input,
    });
    if (!merged.success) {
      throw new DomainError(
        "INVALID_PROJECT",
        merged.error.issues[0]?.message ?? "Invalid project data.",
      );
    }

    const project = await query.update(id, input, tx);
    if (!project) throw notFound();
    return project;
  });
}
