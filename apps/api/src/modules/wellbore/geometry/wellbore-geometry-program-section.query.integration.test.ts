import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import {
  expectPostgresError,
  openTestDatabase,
  type QueryTestContext,
  testDatabaseUrl,
  withTestWells,
} from "../tests/query-test-helpers";

// Opt in explicitly; normal unit tests neither connect to nor modify an application database.
describe.skipIf(!testDatabaseUrl)(
  "wellbore-geometry-program-section queries (PostgreSQL)",
  () => {
    let context: QueryTestContext;
    beforeAll(async () => {
      context = await openTestDatabase();
    });
    afterAll(async () => {
      await context?.close();
    });

    it("creates, reads, updates, and deletes planned sections with well isolation", async () => {
      await withTestWells(context.database, async (tx, { wellA, wellB }) => {
        const q = context.queries.wellboreGeometryProgramSectionsQueries;
        expect(await q.findManyByWellId(wellA, tx)).toEqual([]);
        const data = {
          planned_hole_diameter_inch: 12.25,
          planned_section_td_m: 100,
          well_id: wellB,
          id: crypto.randomUUID(),
          created_at: new Date(0),
        };
        const row = await q.create(wellA, data, tx);
        expect(row.well_id).toBe(wellA);
        expect(row.id).not.toBe(data.id);
        expect(row.created_at.getTime()).toBeGreaterThan(0);
        expect(row.planned_casing_od_inch).toBeNull();
        expect(await q.findByIdAndWellId(row.id, wellA, tx)).toEqual(row);
        expect(await q.findManyByWellId(wellA, tx)).toEqual([row]);
        expect(await q.findManyByWellId(wellB, tx)).toEqual([]);
        expect(await q.findByIdAndWellId(row.id, wellB, tx)).toBeUndefined();
        expect(
          await q.updateByIdAndWellId(
            row.id,
            wellB,
            { planned_section_td_m: 200 },
            tx,
          ),
        ).toBeUndefined();
        expect(await q.deleteByIdAndWellId(row.id, wellB, tx)).toBeUndefined();
        const patch = {
          planned_casing_od_inch: 9.625,
          well_id: wellB,
          id: crypto.randomUUID(),
          created_at: new Date(0),
        };
        const updated = await q.updateByIdAndWellId(row.id, wellA, patch, tx);
        expect(updated).toEqual({
          ...row,
          planned_casing_od_inch: 9.625,
          updated_at: expect.any(Date),
        });
        const cleared = await q.updateByIdAndWellId(
          row.id,
          wellA,
          { planned_casing_od_inch: null },
          tx,
        );
        expect(cleared?.planned_casing_od_inch).toBeNull();
        expect(await q.deleteByIdAndWellId(row.id, wellA, tx)).toEqual(cleared);
        expect(await q.findByIdAndWellId(row.id, wellA, tx)).toBeUndefined();
        expect(
          await q.updateByIdAndWellId(
            row.id,
            wellA,
            { planned_section_td_m: 200 },
            tx,
          ),
        ).toBeUndefined();
        expect(await q.deleteByIdAndWellId(row.id, wellA, tx)).toBeUndefined();
      });
    });

    it("orders sections by termination depth and permits equal depths in different wells", async () => {
      await withTestWells(context.database, async (tx, { wellA, wellB }) => {
        const q = context.queries.wellboreGeometryProgramSectionsQueries;
        const data = {
          planned_hole_diameter_inch: 12.25,
          planned_section_td_m: 100,
        };
        await q.create(wellA, { ...data, planned_section_td_m: 300 }, tx);
        await q.create(wellA, data, tx);
        await q.create(wellA, { ...data, planned_section_td_m: 200 }, tx);
        await q.create(wellB, data, tx);
        expect(
          (await q.findManyByWellId(wellA, tx)).map(
            (row) => row.planned_section_td_m,
          ),
        ).toEqual([100, 200, 300]);
        expect(
          (await q.findManyByWellId(wellB, tx)).map(
            (row) => row.planned_section_td_m,
          ),
        ).toEqual([100]);
      });
    });

    it("preserves duplicate termination-depth violations from PostgreSQL", async () => {
      await expectPostgresError(
        withTestWells(context.database, async (tx, { wellA }) => {
          const q = context.queries.wellboreGeometryProgramSectionsQueries;
          const data = {
            planned_hole_diameter_inch: 12.25,
            planned_section_td_m: 100,
          };
          await q.create(wellA, data, tx);
          await q.create(wellA, data, tx);
        }),
        "23505",
      );
    });
  },
);
