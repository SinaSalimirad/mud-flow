import { DrizzleQueryError } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/pg-core";
import { DatabaseError } from "pg";
import { wells } from "../../db/schema";
import { DomainError } from "../../lib/errors/domain-error";

const table = getTableConfig(wells);
const requiredFields = [
  "project_id",
  "name",
  "designation",
  "well_type",
  "status",
  "spud_date",
  "rig_name",
  "rig_type",
];

/** Match actual Well storage constraints and preserve unrelated infrastructure failures. */
export function mapWellDatabaseError(error: unknown): unknown {
  if (error instanceof DomainError) return error;
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  if (
    !(cause instanceof DatabaseError) ||
    cause.table !== table.name ||
    (cause.schema && cause.schema !== (table.schema ?? "public"))
  )
    return error;
  const options = { cause: error };
  if (
    cause.code === "23503" &&
    cause.constraint === "wells_project_id_projects_id_fk"
  )
    return new DomainError("PROJECT_NOT_FOUND", "Project not found.", options);
  if (
    cause.code === "23505" &&
    cause.constraint === "wells_project_id_name_unique"
  )
    return new DomainError(
      "DUPLICATE_WELL_NAME",
      "A well with this name already exists in the project.",
      options,
    );
  if (
    (cause.code === "23514" &&
      table.checks.some((check) => check.name === cause.constraint)) ||
    (cause.code === "23502" &&
      cause.column !== undefined &&
      requiredFields.includes(cause.column))
  )
    return new DomainError(
      "INVALID_WELL",
      "Well data violates storage constraints.",
      options,
    );
  return error;
}
