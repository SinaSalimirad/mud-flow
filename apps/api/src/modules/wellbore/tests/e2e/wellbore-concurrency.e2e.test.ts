import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { and, eq } from "drizzle-orm";
import {
  wellboreGeometryProgramSectionSelectSchema,
  wellboreSurveyStationSelectSchema,
} from "validation";
import {
  wellboreGeometryProgramSections,
  wellboreSurveyStations,
  wells,
} from "../../../../db/schema";
import { withCommittedTestWells } from "../service-test-helpers";
import { simultaneousRequests } from "./concurrency-helpers";
import {
  type E2EContext,
  errorResponse,
  openE2EContext,
  parsedResponse,
  programInput,
  resourcePath,
  surveyInput,
} from "./e2e-helpers";

describe("concurrent HTTP mutations through PostgreSQL", () => {
  let context: E2EContext;
  beforeAll(async () => {
    context = await openE2EContext();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("allows only one mutually incompatible diameter PATCH and validates the latest locked state", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/program-sections");
      const row = await parsedResponse(
        await context.request(path, "POST", programInput),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      const responses = await simultaneousRequests(
        context.database,
        (tx) =>
          tx
            .select()
            .from(wellboreGeometryProgramSections)
            .where(eq(wellboreGeometryProgramSections.id, row.id))
            .for("update"),
        [
          () =>
            context.request(`${path}/${row.id}`, "PATCH", {
              planned_hole_diameter_inch: 10,
            }),
          () =>
            context.request(`${path}/${row.id}`, "PATCH", {
              planned_casing_od_inch: 11,
            }),
        ],
      );
      expect(responses.map((response) => response.status).sort()).toEqual([
        200, 422,
      ]);
      for (const response of responses) {
        if (response.status === 422)
          await errorResponse(
            response,
            422,
            "INVALID_GEOMETRY_PROGRAM_SECTION",
          );
        else
          await parsedResponse(
            response,
            200,
            wellboreGeometryProgramSectionSelectSchema,
          );
      }
      const [stored] = await context.database
        .select()
        .from(wellboreGeometryProgramSections)
        .where(eq(wellboreGeometryProgramSections.id, row.id));
      expect(stored).toBeDefined();
      if (!stored || stored.planned_casing_od_inch === null)
        throw new Error(
          "Expected the unchanged or successfully patched casing diameter.",
        );
      expect(stored.planned_casing_od_inch).toBeLessThan(
        stored.planned_hole_diameter_inch,
      );
      expect([
        [10, 9.625],
        [12.25, 11],
      ]).toContainEqual([
        stored.planned_hole_diameter_inch,
        stored.planned_casing_od_inch,
      ]);
    });
  });

  it("preserves two compatible changes on the same survey station", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "survey-stations");
      const row = await parsedResponse(
        await context.request(path, "POST", surveyInput),
        201,
        wellboreSurveyStationSelectSchema,
      );
      const responses = await simultaneousRequests(
        context.database,
        (tx) =>
          tx
            .select()
            .from(wellboreSurveyStations)
            .where(eq(wellboreSurveyStations.id, row.id))
            .for("update"),
        [
          () =>
            context.request(`${path}/${row.id}`, "PATCH", {
              inclination_deg: 120,
            }),
          () =>
            context.request(`${path}/${row.id}`, "PATCH", { azimuth_deg: 90 }),
        ],
      );
      expect(responses.map((response) => response.status)).toEqual([200, 200]);
      const [stored] = await context.database
        .select()
        .from(wellboreSurveyStations)
        .where(eq(wellboreSurveyStations.id, row.id));
      expect(stored).toMatchObject({
        inclination_deg: 120,
        azimuth_deg: 90,
        md_m: surveyInput.md_m,
      });
    });
  });

  const uniquenessCases = [
    {
      name: "program",
      path: "geometry/program-sections",
      input: programInput,
      conflict: "DUPLICATE_PLANNED_SECTION_DEPTH",
      rows: (wellId: string) =>
        context.database
          .select({ id: wellboreGeometryProgramSections.id })
          .from(wellboreGeometryProgramSections)
          .where(
            and(
              eq(wellboreGeometryProgramSections.well_id, wellId),
              eq(
                wellboreGeometryProgramSections.planned_section_td_m,
                programInput.planned_section_td_m,
              ),
            ),
          ),
    },
    {
      name: "survey",
      path: "survey-stations",
      input: surveyInput,
      conflict: "DUPLICATE_SURVEY_STATION",
      rows: (wellId: string) =>
        context.database
          .select({ id: wellboreSurveyStations.id })
          .from(wellboreSurveyStations)
          .where(
            and(
              eq(wellboreSurveyStations.well_id, wellId),
              eq(wellboreSurveyStations.md_m, surveyInput.md_m),
            ),
          ),
    },
  ];
  for (const testCase of uniquenessCases) {
    it(`persists exactly one ${testCase.name} record under concurrent duplicate POST requests`, async () => {
      await withCommittedTestWells(context.database, async ({ wellA }) => {
        const path = resourcePath(wellA, testCase.path);
        const responses = await simultaneousRequests(
          context.database,
          (tx) =>
            tx.select().from(wells).where(eq(wells.id, wellA)).for("update"),
          [
            () => context.request(path, "POST", testCase.input),
            () => context.request(path, "POST", testCase.input),
          ],
        );
        expect(responses.map((response) => response.status).sort()).toEqual([
          201, 409,
        ]);
        for (const response of responses) {
          if (response.status === 409)
            await errorResponse(response, 409, testCase.conflict);
        }
        expect(await testCase.rows(wellA)).toHaveLength(1);
      });
    });
  }
});
