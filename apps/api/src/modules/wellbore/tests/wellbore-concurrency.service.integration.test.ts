import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { ZodError } from "zod";
import { DomainError } from "../../../lib/errors/domain-error";
import {
  openTestDatabase,
  type QueryTestContext,
  testDatabaseUrl,
} from "./query-test-helpers";
import {
  runBlockedPatch,
  withCommittedTestWells,
} from "./service-test-helpers";

describe.skipIf(!testDatabaseUrl)(
  "concurrent Wellbore PATCH (PostgreSQL)",
  () => {
    let context: QueryTestContext;
    beforeAll(async () => {
      context = await openTestDatabase();
    });
    afterAll(async () => {
      await context?.close();
    });

    it("waits for the current interval state before validating a dependent depth change", async () => {
      await withCommittedTestWells(context.database, async ({ wellA }) => {
        const service = context.queries.wellboreGeometryIntervalsServices;
        const query = context.queries.wellboreGeometryIntervalsQueries;
        const row = await service.create(
          wellA,
          {
            section_type: "open-hole",
            top_md_m: 0,
            bottom_md_m: 100,
            bore_diameter_inch: 8.5,
          },
          context.database,
        );
        const outcome = await runBlockedPatch(
          context.database,
          (tx) => query.findByIdAndWellIdForUpdate(row.id, wellA, tx),
          (tx) => service.update(wellA, row.id, { bottom_md_m: 200 }, tx),
          () =>
            service.update(wellA, row.id, { top_md_m: 150 }, context.database),
        );
        expect(outcome.status).toBe("fulfilled");
        const updated = await service.findById(wellA, row.id, context.database);
        expect(updated.top_md_m).toBe(150);
        expect(updated.bottom_md_m).toBe(200);
      });
    });

    it("rejects casing that no longer fits after a concurrent planned hole-diameter change", async () => {
      await withCommittedTestWells(context.database, async ({ wellA }) => {
        const service = context.queries.wellboreGeometryProgramSectionsServices;
        const query = context.queries.wellboreGeometryProgramSectionsQueries;
        const row = await service.create(
          wellA,
          {
            planned_hole_diameter_inch: 12.25,
            planned_casing_od_inch: 9.625,
            planned_section_td_m: 1000,
          },
          context.database,
        );
        const outcome = await runBlockedPatch(
          context.database,
          (tx) => query.findByIdAndWellIdForUpdate(row.id, wellA, tx),
          (tx) =>
            service.update(
              wellA,
              row.id,
              { planned_hole_diameter_inch: 10 },
              tx,
            ),
          () =>
            service.update(
              wellA,
              row.id,
              { planned_casing_od_inch: 11 },
              context.database,
            ),
        );
        expect(outcome.status).toBe("rejected");
        if (outcome.status === "rejected") {
          expect(outcome.reason).toBeInstanceOf(DomainError);
          if (outcome.reason instanceof DomainError) {
            expect(outcome.reason.code).toBe(
              "INVALID_GEOMETRY_PROGRAM_SECTION",
            );
            expect(outcome.reason.cause).toBeInstanceOf(ZodError);
          }
        }
        const updated = await service.findById(wellA, row.id, context.database);
        expect(updated.planned_hole_diameter_inch).toBe(10);
        expect(updated.planned_casing_od_inch).toBe(9.625);
      });
    });

    it("serializes survey PATCH operations without overwriting unrelated measurements", async () => {
      await withCommittedTestWells(context.database, async ({ wellA }) => {
        const service = context.queries.wellboreSurveyStationsServices;
        const query = context.queries.wellboreSurveyStationsQueries;
        const row = await service.create(
          wellA,
          { md_m: 0, inclination_deg: 0, azimuth_deg: 0 },
          context.database,
        );
        const outcome = await runBlockedPatch(
          context.database,
          (tx) => query.findByIdAndWellIdForUpdate(row.id, wellA, tx),
          (tx) => service.update(wellA, row.id, { inclination_deg: 120 }, tx),
          () =>
            service.update(
              wellA,
              row.id,
              { azimuth_deg: 90 },
              context.database,
            ),
        );
        expect(outcome.status).toBe("fulfilled");
        const updated = await service.findById(wellA, row.id, context.database);
        expect(updated.inclination_deg).toBe(120);
        expect(updated.azimuth_deg).toBe(90);
      });
    });
  },
);
