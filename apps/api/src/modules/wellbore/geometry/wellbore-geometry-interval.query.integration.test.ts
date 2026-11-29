import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { wellboreGeometryIntervals } from "../../../db/schema";
import {
  expectPostgresError,
  openTestDatabase,
  type QueryTestContext,
  testDatabaseUrl,
  withTestWells,
} from "../tests/query-test-helpers";

// Opt in explicitly; normal unit tests neither connect to nor modify an application database.
describe.skipIf(!testDatabaseUrl)(
  "wellbore-geometry-interval queries (PostgreSQL)",
  () => {
    let context: QueryTestContext;
    beforeAll(async () => {
      context = await openTestDatabase();
    });
    afterAll(async () => {
      await context?.close();
    });

    it("creates, reads, updates, and deletes actual intervals with well isolation", async () => {
      await withTestWells(context.database, async (tx, { wellA, wellB }) => {
        const q = context.queries.wellboreGeometryIntervalsQueries;
        expect(await q.findManyByWellId(wellA, tx)).toEqual([]);
        const data = {
          section_type: "casing" as const,
          top_md_m: 0,
          bottom_md_m: 100,
          outer_diameter_inch: 9.625,
          bore_diameter_inch: 8.0625,
          grade: "P110",
          well_id: wellB,
          id: crypto.randomUUID(),
          created_at: new Date(0),
          updated_at: new Date(0),
        };
        const row = await q.create(wellA, data, tx);
        expect(row.well_id).toBe(wellA);
        expect(row.id).not.toBe(data.id);
        expect(row.created_at.getTime()).toBeGreaterThan(0);
        expect(row.linear_weight_lb_ft).toBeNull();
        expect(await q.findByIdAndWellId(row.id, wellA, tx)).toEqual(row);
        expect(await q.findManyByWellId(wellA, tx)).toEqual([row]);
        expect(await q.findManyByWellId(wellB, tx)).toEqual([]);
        expect(await q.findByIdAndWellId(row.id, wellB, tx)).toBeUndefined();
        expect(
          await q.updateByIdAndWellId(row.id, wellB, { grade: null }, tx),
        ).toBeUndefined();
        expect(await q.deleteByIdAndWellId(row.id, wellB, tx)).toBeUndefined();
        // An old timestamp makes the shared update hook observable without timing-dependent sleeps.
        await tx
          .update(wellboreGeometryIntervals)
          .set({ updated_at: new Date(0) })
          .where(eq(wellboreGeometryIntervals.id, row.id));
        const patch = {
          grade: null,
          id: crypto.randomUUID(),
          well_id: wellB,
          created_at: new Date(0),
          updated_at: new Date(0),
        };
        const updated = await q.updateByIdAndWellId(row.id, wellA, patch, tx);
        expect(updated).toEqual({
          ...row,
          grade: null,
          updated_at: expect.any(Date),
        });
        expect(updated?.updated_at.getTime()).toBeGreaterThan(0);
        expect(await q.deleteByIdAndWellId(row.id, wellA, tx)).toEqual(updated);
        expect(await q.findByIdAndWellId(row.id, wellA, tx)).toBeUndefined();
        expect(
          await q.updateByIdAndWellId(row.id, wellA, { grade: "P110" }, tx),
        ).toBeUndefined();
        expect(await q.deleteByIdAndWellId(row.id, wellA, tx)).toBeUndefined();
      });
    });

    it("keeps nested geometry and orders depth ties deterministically by ID", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const q = context.queries.wellboreGeometryIntervalsQueries;
        const casing = {
          section_type: "casing" as const,
          top_md_m: 0,
          bottom_md_m: 1000,
          outer_diameter_inch: 9.625,
          bore_diameter_inch: 8.0625,
        };
        const deep = await q.create(
          wellA,
          {
            section_type: "liner",
            top_md_m: 500,
            bottom_md_m: 1500,
            outer_diameter_inch: 7,
            bore_diameter_inch: 6,
          },
          tx,
        );
        const firstTie = await q.create(wellA, casing, tx);
        const secondTie = await q.create(wellA, casing, tx);
        const shallow = await q.create(
          wellA,
          { ...casing, bottom_md_m: 100 },
          tx,
        );
        const openHole = await q.create(
          wellA,
          {
            section_type: "open-hole",
            top_md_m: 1500,
            bottom_md_m: 2000,
            bore_diameter_inch: 6,
          },
          tx,
        );
        const ties = [firstTie.id, secondTie.id].sort();
        expect(
          (await q.findManyByWellId(wellA, tx)).map((row) => row.id),
        ).toEqual([shallow.id, ...ties, deep.id, openHole.id]);
        expect(openHole.outer_diameter_inch).toBeNull();
        expect(openHole.linear_weight_lb_ft).toBeNull();
        expect(openHole.grade).toBeNull();
      });
    });

    it("preserves geometry check-constraint errors for the service layer", async () => {
      await expectPostgresError(
        withTestWells(context.database, async (tx, { wellA }) => {
          await context.queries.wellboreGeometryIntervalsQueries.create(
            wellA,
            {
              section_type: "open-hole",
              top_md_m: 100,
              bottom_md_m: 100,
              bore_diameter_inch: 8.5,
            },
            tx,
          );
        }),
        "23514",
      );
    });
  },
);
