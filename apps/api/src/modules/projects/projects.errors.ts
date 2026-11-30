import { DrizzleQueryError } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/pg-core";
import { DatabaseError } from "pg";
import { projects } from "../../db/schema";
import { DomainError } from "../../lib/errors/domain-error";

const table = getTableConfig(projects);

/** Only confirmed Project CHECK failures are business errors; infrastructure failures propagate. */
export function mapProjectDatabaseError(error: unknown): unknown {
  if (error instanceof DomainError) return error;
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  if (
    cause instanceof DatabaseError &&
    cause.code === "23514" &&
    cause.table === table.name &&
    (!cause.schema || cause.schema === (table.schema ?? "public")) &&
    table.checks.some((check) => check.name === cause.constraint)
  ) {
    return new DomainError(
      "INVALID_PROJECT",
      "Project data violates storage constraints.",
      {
        cause: error,
      },
    );
  }
  return error;
}
