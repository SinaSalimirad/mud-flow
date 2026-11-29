import { describe, expect, it } from "bun:test";
import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";
import { DomainError } from "../../../lib/errors/domain-error";
import { mapWellboreDatabaseError } from "../wellbore.errors";

function databaseError(code: string, table: string, constraint?: string) {
  const error = new DatabaseError("Private database detail", 0, "error");
  error.code = code;
  error.table = table;
  error.constraint = constraint;
  return error;
}

const resources = [
  ["GEOMETRY_INTERVAL", "wellbore_geometry_intervals"],
  ["GEOMETRY_PROGRAM_SECTION", "wellbore_geometry_program_sections"],
  ["SURVEY_STATION", "wellbore_survey_stations"],
] as const;

describe("wellbore database error translation", () => {
  for (const [resource, table] of resources) {
    it(`maps the recognized ${resource} well foreign key and retains its cause`, () => {
      const original = databaseError(
        "23503",
        table,
        `${table}_well_id_wells_id_fk`,
      );
      const wrapped = new DrizzleQueryError("private SQL", [], original);
      const result = mapWellboreDatabaseError(wrapped, resource, "create");
      expect(result).toBeInstanceOf(DomainError);
      expect(result).toHaveProperty("code", "WELL_NOT_FOUND");
      expect(result).toHaveProperty("cause", wrapped);
      if (result instanceof DomainError)
        expect(result.message).not.toContain("private SQL");
    });

    it(`does not misclassify unrelated ${resource} database violations`, () => {
      for (const code of [
        "23505",
        "23503",
        "23514",
        "23502",
        "22003",
        "08006",
      ]) {
        const unrelated = databaseError(code, table, "unrecognized_constraint");
        expect(mapWellboreDatabaseError(unrelated, resource, "update")).toBe(
          unrelated,
        );
        unrelated.table = "unrelated_table";
        expect(mapWellboreDatabaseError(unrelated, resource, "remove")).toBe(
          unrelated,
        );
      }
      const unexpected = new Error("Unexpected connection failure");
      expect(mapWellboreDatabaseError(unexpected, resource, "create")).toBe(
        unexpected,
      );
    });
  }

  it("distinguishes duplicate survey and planned depths from primary-key violations", () => {
    const program = databaseError(
      "23505",
      "wellbore_geometry_program_sections",
      "wellbore_geometry_program_sections_well_id_td_uidx",
    );
    expect(
      mapWellboreDatabaseError(program, "GEOMETRY_PROGRAM_SECTION", "create"),
    ).toHaveProperty("code", "DUPLICATE_PLANNED_SECTION_DEPTH");
    const survey = databaseError(
      "23505",
      "wellbore_survey_stations",
      "wellbore_survey_stations_well_id_md_m_uidx",
    );
    expect(
      mapWellboreDatabaseError(survey, "SURVEY_STATION", "update"),
    ).toHaveProperty("code", "DUPLICATE_SURVEY_STATION");
    survey.constraint = "wellbore_survey_stations_pkey";
    expect(mapWellboreDatabaseError(survey, "SURVEY_STATION", "create")).toBe(
      survey,
    );
  });

  it("maps known check and required engineering-column violations", () => {
    const check = databaseError(
      "23514",
      "wellbore_survey_stations",
      "wellbore_survey_stations_azimuth_range",
    );
    expect(
      mapWellboreDatabaseError(check, "SURVEY_STATION", "create"),
    ).toHaveProperty("code", "INVALID_SURVEY_STATION");
    const required = databaseError(
      "23502",
      "wellbore_geometry_program_sections",
    );
    required.column = "planned_hole_diameter_inch";
    expect(
      mapWellboreDatabaseError(required, "GEOMETRY_PROGRAM_SECTION", "create"),
    ).toHaveProperty("code", "INVALID_GEOMETRY_PROGRAM_SECTION");
    required.column = "id";
    expect(
      mapWellboreDatabaseError(required, "GEOMETRY_PROGRAM_SECTION", "create"),
    ).toBe(required);
  });

  it("maps only numeric typmod overflows from the targeted write", () => {
    const overflow = databaseError("22003", "wellbore_survey_stations");
    overflow.routine = "apply_typmod";
    expect(
      mapWellboreDatabaseError(overflow, "SURVEY_STATION", "create"),
    ).toHaveProperty("code", "INVALID_SURVEY_STATION");
    overflow.table = "another_table";
    expect(mapWellboreDatabaseError(overflow, "SURVEY_STATION", "create")).toBe(
      overflow,
    );
  });

  it("does not treat an outbound well foreign key as an inbound deletion dependency", () => {
    const conflict = databaseError(
      "23503",
      "wellbore_geometry_intervals",
      "wellbore_geometry_intervals_well_id_wells_id_fk",
    );
    expect(
      mapWellboreDatabaseError(conflict, "GEOMETRY_INTERVAL", "remove"),
    ).toBe(conflict);
  });
});
