import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { wells } from "../../../db/schema";
import {
  openTestDatabase,
  type QueryTestContext,
  testDatabaseUrl,
  withTestWells,
} from "./query-test-helpers";
import {
  runBlockedPatch,
  withCommittedTestWells,
} from "./service-test-helpers";

describe.skipIf(!testDatabaseUrl)(
  "service database-error mapping (PostgreSQL)",
  () => {
    let context: QueryTestContext;
    beforeAll(async () => {
      context = await openTestDatabase();
    });
    afterAll(async () => {
      await context?.close();
    });

    for (const resource of ["geometry", "program", "survey"] as const) {
      it(`maps a ${resource} foreign key failure if the parent is deleted after the existence check`, async () => {
        await withCommittedTestWells(context.database, async ({ wellB }) => {
          const create = () => {
            if (resource === "geometry")
              return context.queries.wellboreGeometryIntervalsServices.create(
                wellB,
                {
                  section_type: "open-hole",
                  top_md_m: 0,
                  bottom_md_m: 100,
                  bore_diameter_inch: 8.5,
                },
                context.database,
              );
            if (resource === "program")
              return context.queries.wellboreGeometryProgramSectionsServices.create(
                wellB,
                {
                  planned_hole_diameter_inch: 8.5,
                  planned_section_td_m: 100,
                },
                context.database,
              );
            return context.queries.wellboreSurveyStationsServices.create(
              wellB,
              {
                md_m: 0,
                inclination_deg: 0,
                azimuth_deg: 0,
              },
              context.database,
            );
          };
          const outcome = await runBlockedPatch(
            context.database,
            (tx) => tx.delete(wells).where(eq(wells.id, wellB)),
            async () => {},
            create,
          );
          expect(outcome.status).toBe("rejected");
          if (outcome.status === "rejected") {
            expect(outcome.reason).toHaveProperty("code", "WELL_NOT_FOUND");
            expect(outcome.reason).toHaveProperty("cause.cause.code", "23503");
          }
        });
      });
    }

    it("maps a check violation without exposing database details in the domain message", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        // Deliberately bypass the request validator; database enforcement remains authoritative.
        const operation = tx.transaction((nested) =>
          context.queries.wellboreGeometryIntervalsServices.create(
            wellA,
            {
              section_type: "open-hole",
              top_md_m: 100,
              bottom_md_m: 100,
              bore_diameter_inch: 8.5,
            },
            nested,
          ),
        );
        await expect(operation).rejects.toHaveProperty(
          "code",
          "INVALID_GEOMETRY_INTERVAL",
        );
        await expect(operation).rejects.toHaveProperty(
          "cause.cause.code",
          "23514",
        );
      });
    });

    it("maps actual PostgreSQL numeric overflow and not-null errors", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const service = context.queries.wellboreSurveyStationsServices;
        const overflow = tx.transaction((nested) =>
          service.create(
            wellA,
            {
              md_m: 0,
              inclination_deg: 1000,
              azimuth_deg: 0,
            },
            nested,
          ),
        );
        await expect(overflow).rejects.toHaveProperty(
          "code",
          "INVALID_SURVEY_STATION",
        );
        await expect(overflow).rejects.toHaveProperty(
          "cause.cause.code",
          "22003",
        );
        const missingField = { md_m: 0, azimuth_deg: 0 };
        const notNull = tx.transaction((nested) =>
          service.create(
            wellA,
            // @ts-expect-error Exercise database enforcement when the typed input contract is bypassed.
            missingField,
            nested,
          ),
        );
        await expect(notNull).rejects.toHaveProperty(
          "code",
          "INVALID_SURVEY_STATION",
        );
        await expect(notNull).rejects.toHaveProperty(
          "cause.cause.code",
          "23502",
        );
      });
    });
  },
);
