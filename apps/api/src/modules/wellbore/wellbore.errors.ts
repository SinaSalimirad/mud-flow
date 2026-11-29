import { DrizzleQueryError, is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { DatabaseError } from "pg";
import {
  wellboreGeometryIntervalDataSchema,
  wellboreGeometryProgramSectionDataSchema,
  wellboreSurveyStationDataSchema,
} from "validation";
import * as schema from "../../db/schema";
import { DomainError } from "../../lib/errors/domain-error";

const resources = {
  GEOMETRY_INTERVAL: {
    table: getTableConfig(schema.wellboreGeometryIntervals),
    fields: Object.keys(wellboreGeometryIntervalDataSchema.shape),
  },
  GEOMETRY_PROGRAM_SECTION: {
    table: getTableConfig(schema.wellboreGeometryProgramSections),
    fields: Object.keys(wellboreGeometryProgramSectionDataSchema.shape),
  },
  SURVEY_STATION: {
    table: getTableConfig(schema.wellboreSurveyStations),
    fields: Object.keys(wellboreSurveyStationDataSchema.shape),
  },
};
type Resource = keyof typeof resources;
type Operation = "create" | "update" | "remove";

/** Match the actual table/constraint, not merely a SQLSTATE shared by unrelated failures. */
export function mapWellboreDatabaseError(
  error: unknown,
  resource: Resource,
  operation: Operation,
): unknown {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  if (!(cause instanceof DatabaseError)) return error;
  const { table } = resources[resource];
  const sameTable = cause.table === table.name;
  const options = { cause: error };

  if (operation === "remove") {
    // Only actual inbound foreign keys can make a child resource "in use".
    if (
      cause.code === "23503" &&
      isKnownReferencingConstraint(cause, table.name)
    ) {
      return new DomainError(
        "RESOURCE_IN_USE",
        "Resource is referenced by existing data.",
        options,
      );
    }
    return error;
  }
  if (
    sameTable &&
    cause.code === "23503" &&
    table.foreignKeys.some((key) => key.getName() === cause.constraint)
  ) {
    return new DomainError("WELL_NOT_FOUND", "Well not found.", options);
  }
  if (sameTable && cause.code === "23505") {
    return mapDuplicateDepth(cause, resource, options) ?? error;
  }

  if (isEngineeringViolation(cause, resource, operation)) {
    return new DomainError(
      `INVALID_${resource}`,
      "Engineering data violates the resource's storage constraints.",
      options,
    );
  }
  return error;
}

function isEngineeringViolation(
  cause: DatabaseError,
  resource: Resource,
  operation: Operation,
): boolean {
  const { table, fields } = resources[resource];
  const sameTable = cause.table === table.name;
  const knownCheck =
    sameTable &&
    cause.code === "23514" &&
    table.checks.some((check) => check.name === cause.constraint);
  const requiredField =
    sameTable &&
    cause.code === "23502" &&
    cause.column !== undefined &&
    fields.includes(cause.column);
  // PostgreSQL numeric typmod overflow omits table/column; these queries write only engineering numerics.
  const numericOverflow =
    operation !== "remove" &&
    cause.code === "22003" &&
    cause.routine === "apply_typmod" &&
    (!cause.table || sameTable);
  return knownCheck || requiredField || numericOverflow;
}

function isKnownReferencingConstraint(
  cause: DatabaseError,
  targetTable: string,
): boolean {
  return Object.values(schema).some((candidate) => {
    if (!is(candidate, PgTable)) return false;
    const table = getTableConfig(candidate);
    return (
      table.name === cause.table &&
      table.foreignKeys.some(
        (key) =>
          key.getName() === cause.constraint &&
          getTableConfig(key.reference().foreignTable).name === targetTable,
      )
    );
  });
}

function mapDuplicateDepth(
  cause: DatabaseError,
  resource: Resource,
  options: ErrorOptions,
): DomainError | undefined {
  if (
    resource === "GEOMETRY_PROGRAM_SECTION" &&
    cause.constraint === "wellbore_geometry_program_sections_well_id_td_uidx"
  ) {
    return new DomainError(
      "DUPLICATE_PLANNED_SECTION_DEPTH",
      "A planned section already ends at this depth in this well.",
      options,
    );
  }
  if (
    resource === "SURVEY_STATION" &&
    cause.constraint === "wellbore_survey_stations_well_id_md_m_uidx"
  ) {
    return new DomainError(
      "DUPLICATE_SURVEY_STATION",
      "A survey station already exists at this measured depth in this well.",
      options,
    );
  }
  return undefined;
}
