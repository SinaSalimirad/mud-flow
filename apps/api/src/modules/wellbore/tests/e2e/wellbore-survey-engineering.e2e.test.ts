import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import {
  wellboreSurveyStationListSchema,
  wellboreSurveyStationSelectSchema,
} from "validation";
import { wellboreSurveyStations } from "../../../../db/schema";
import { withCommittedTestWells } from "../service-test-helpers";
import {
  type E2EContext,
  errorResponse,
  openE2EContext,
  parsedResponse,
  resourcePath,
  surveyInput,
} from "./e2e-helpers";

describe("survey engineering through HTTP", () => {
  let context: E2EContext;
  beforeAll(async () => {
    context = await openE2EContext();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("persists zero depth, upward inclinations, canonical azimuths, and measured-depth ordering", async () => {
    await withCommittedTestWells(context.database, async ({ wellA, wellB }) => {
      const path = resourcePath(wellA, "survey-stations");
      // A nonzero first station is valid; neither station spacing nor a zero origin is required.
      for (const [md_m, inclination_deg, azimuth_deg] of [
        [300, 180, 359.999],
        [0, 0, 0],
        [120, 90, 10],
        [250, 120, 20],
      ]) {
        await parsedResponse(
          await context.request(path, "POST", {
            md_m,
            inclination_deg,
            azimuth_deg,
          }),
          201,
          wellboreSurveyStationSelectSchema,
        );
      }
      const rows = await parsedResponse(
        await context.request(path),
        200,
        wellboreSurveyStationListSchema,
      );
      expect(rows.map((row) => row.md_m)).toEqual([0, 120, 250, 300]);
      expect(rows.map((row) => row.inclination_deg)).toEqual([0, 90, 120, 180]);
      expect(rows.at(-1)?.azimuth_deg).toBe(359.999);
      await errorResponse(
        await context.request(path, "POST", { ...surveyInput, md_m: 0 }),
        409,
        "DUPLICATE_SURVEY_STATION",
      );
      await parsedResponse(
        await context.request(resourcePath(wellB, "survey-stations"), "POST", {
          ...surveyInput,
          md_m: 0,
        }),
        201,
        wellboreSurveyStationSelectSchema,
      );
      expect(
        await context.database
          .select()
          .from(wellboreSurveyStations)
          .where(eq(wellboreSurveyStations.well_id, wellA)),
      ).toHaveLength(4);
    });
  });

  it("rejects invalid angles and precision before insertion, without changing existing data", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "survey-stations");
      for (const patch of [
        { md_m: -1 },
        { inclination_deg: -1 },
        { inclination_deg: 180.001 },
        { azimuth_deg: -0.001 },
        { azimuth_deg: 360 },
        { inclination_deg: 35.1251 },
        { azimuth_deg: 45.0001 },
        { md_m: 1500.001 },
        { md_m: 1000000 },
        { md_m: "1500" },
        { inclination_deg: true },
        { azimuth_deg: null },
      ])
        await errorResponse(
          await context.request(path, "POST", { ...surveyInput, ...patch }),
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
