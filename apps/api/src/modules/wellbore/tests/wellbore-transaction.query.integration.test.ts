import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import {
  openTestDatabase,
  type QueryTestContext,
  testDatabaseUrl,
  withTestWells,
} from "./query-test-helpers";

// Opt in explicitly; normal unit tests neither connect to nor modify an application database.
describe.skipIf(!testDatabaseUrl)(
  "wellbore-transaction queries (PostgreSQL)",
  () => {
    let context: QueryTestContext;
    beforeAll(async () => {
      context = await openTestDatabase();
    });
    afterAll(async () => {
      await context?.close();
    });

    it("rolls back changes made through every query module in a caller-owned transaction", async () => {
      let geometryId = "";
      let programId = "";
      let surveyId = "";
      let wellId = "";
      await withTestWells(context.database, async (tx, { wellA }) => {
        wellId = wellA;
        geometryId = (
          await context.queries.wellboreGeometryIntervalsQueries.create(
            wellA,
            {
              section_type: "open-hole",
              top_md_m: 0,
              bottom_md_m: 100,
              bore_diameter_inch: 8.5,
            },
            tx,
          )
        ).id;
        programId = (
          await context.queries.wellboreGeometryProgramSectionsQueries.create(
            wellA,
            { planned_hole_diameter_inch: 8.5, planned_section_td_m: 100 },
            tx,
          )
        ).id;
        surveyId = (
          await context.queries.wellboreSurveyStationsQueries.create(
            wellA,
            { md_m: 0, inclination_deg: 0, azimuth_deg: 0 },
            tx,
          )
        ).id;
      });
      expect(
        await context.queries.wellboreGeometryIntervalsQueries.findByIdAndWellId(
          geometryId,
          wellId,
          context.database,
        ),
      ).toBeUndefined();
      expect(
        await context.queries.wellboreGeometryProgramSectionsQueries.findByIdAndWellId(
          programId,
          wellId,
          context.database,
        ),
      ).toBeUndefined();
      expect(
        await context.queries.wellboreSurveyStationsQueries.findByIdAndWellId(
          surveyId,
          wellId,
          context.database,
        ),
      ).toBeUndefined();
    });
  },
);
