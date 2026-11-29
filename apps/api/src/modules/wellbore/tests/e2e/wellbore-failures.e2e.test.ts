import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, sql } from "drizzle-orm";
import {
  wellboreGeometryProgramSectionSelectSchema,
  wellboreSurveyStationSelectSchema,
} from "validation";
import {
  wellboreGeometryProgramSections,
  wellboreSurveyStations,
} from "../../../../db/schema";
import { withCommittedTestWells } from "../service-test-helpers";
import {
  type E2EContext,
  errorResponse,
  openE2EContext,
  parsedResponse,
  programInput,
  resourcePath,
  surveyInput,
} from "./e2e-helpers";

describe("HTTP failure boundaries and rollback through PostgreSQL", () => {
  let context: E2EContext;
  beforeAll(async () => {
    context = await openE2EContext();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("rolls a duplicate-depth PATCH back and releases its lock before the response completes", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/program-sections");
      await parsedResponse(
        await context.request(path, "POST", programInput),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      const second = await parsedResponse(
        await context.request(path, "POST", {
          ...programInput,
          planned_section_td_m: 3000,
        }),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      await errorResponse(
        await context.request(`${path}/${second.id}`, "PATCH", {
          planned_section_td_m: programInput.planned_section_td_m,
        }),
        409,
        "DUPLICATE_PLANNED_SECTION_DEPTH",
      );
      await context.database.transaction(async (tx) => {
        const locked = await tx.execute(
          sql`SELECT id FROM wellbore_geometry_program_sections WHERE id = ${second.id} FOR UPDATE NOWAIT`,
        );
        expect(locked.rows).toHaveLength(1);
      });
      const [stored] = await context.database
        .select()
        .from(wellboreGeometryProgramSections)
        .where(eq(wellboreGeometryProgramSections.id, second.id));
      expect(JSON.parse(JSON.stringify(stored))).toEqual(second);
      await parsedResponse(
        await context.request(`${path}/${second.id}`, "PATCH", {
          planned_section_td_m: 3200,
        }),
        200,
        wellboreGeometryProgramSectionSelectSchema,
      );
    });
  });

  it("releases a lock after merged validation fails and leaves the persisted program unchanged", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/program-sections");
      const row = await parsedResponse(
        await context.request(path, "POST", programInput),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      await errorResponse(
        await context.request(`${path}/${row.id}`, "PATCH", {
          planned_hole_diameter_inch: 8.5,
        }),
        422,
        "INVALID_GEOMETRY_PROGRAM_SECTION",
      );
      await context.database.transaction(async (tx) => {
        const result = await tx.execute(
          sql`SELECT id FROM wellbore_geometry_program_sections WHERE id = ${row.id} FOR UPDATE NOWAIT`,
        );
        expect(result.rows).toHaveLength(1);
      });
      const [stored] = await context.database
        .select()
        .from(wellboreGeometryProgramSections)
        .where(eq(wellboreGeometryProgramSections.id, row.id));
      expect(JSON.parse(JSON.stringify(stored))).toEqual(row);
    });
  });

  it("sanitizes a real unexpected PostgreSQL lock-timeout failure and rolls the request back", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "survey-stations");
      const row = await parsedResponse(
        await context.request(path, "POST", surveyInput),
        201,
        wellboreSurveyStationSelectSchema,
      );
      // A configured PostgreSQL timeout, rather than a mocked application error, drives the 500 response.
      await context.database.transaction(async (holder) => {
        await holder.execute(
          sql`SELECT id FROM wellbore_survey_stations WHERE id = ${row.id} FOR UPDATE`,
        );
        const response = await context.request(`${path}/${row.id}`, "PATCH", {
          inclination_deg: 120,
        });
        const error = await errorResponse(response, 500, "INTERNAL_ERROR");
        expect(error.message).toBe("Something went wrong.");
      });
      const [stored] = await context.database
        .select()
        .from(wellboreSurveyStations)
        .where(eq(wellboreSurveyStations.id, row.id));
      expect(JSON.parse(JSON.stringify(stored))).toEqual(row);
      await parsedResponse(
        await context.request(`${path}/${row.id}`, "PATCH", {
          inclination_deg: 120,
        }),
        200,
        wellboreSurveyStationSelectSchema,
      );
    });
  });

  it("rejects malformed JSON, non-finite JSON numbers, and invalid UUIDs without persisting data", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "survey-stations");
      for (const body of [
        "{",
        '{"md_m": 0, "inclination_deg": NaN, "azimuth_deg": 0}',
      ]) {
        await errorResponse(
          await context.app.handle(
            new Request(`http://localhost${path}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body,
            }),
          ),
          400,
          "BAD_REQUEST",
        );
      }
      await errorResponse(
        await context.app.handle(
          new Request(`http://localhost${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: '{"md_m": 0, "inclination_deg": 1e999, "azimuth_deg": 0}',
          }),
        ),
        422,
        "VALIDATION_ERROR",
      );
      await errorResponse(
        await context.request(resourcePath("invalid", "survey-stations")),
        422,
        "VALIDATION_ERROR",
      );
      expect(
        await context.database
          .select()
          .from(wellboreSurveyStations)
          .where(eq(wellboreSurveyStations.well_id, wellA)),
      ).toEqual([]);
    });
  });
});
