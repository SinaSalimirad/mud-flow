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
  "wellbore-survey-station queries (PostgreSQL)",
  () => {
    let context: QueryTestContext;
    beforeAll(async () => {
      context = await openTestDatabase();
    });
    afterAll(async () => {
      await context?.close();
    });

    it("creates, reads, updates, and deletes survey stations with well isolation", async () => {
      await withTestWells(context.database, async (tx, { wellA, wellB }) => {
        const q = context.queries.wellboreSurveyStationsQueries;
        expect(await q.findManyByWellId(wellA, tx)).toEqual([]);
        const data = {
          md_m: 0,
          inclination_deg: 120,
          azimuth_deg: 359.999,
          well_id: wellB,
          id: crypto.randomUUID(),
          created_at: new Date(0),
        };
        const row = await q.create(wellA, data, tx);
        expect(row.well_id).toBe(wellA);
        expect(row.id).not.toBe(data.id);
        expect(row.created_at.getTime()).toBeGreaterThan(0);
        expect(await q.findByIdAndWellId(row.id, wellA, tx)).toEqual(row);
        expect(await q.findManyByWellId(wellA, tx)).toEqual([row]);
        expect(await q.findManyByWellId(wellB, tx)).toEqual([]);
        expect(await q.findByIdAndWellId(row.id, wellB, tx)).toBeUndefined();
        expect(
          await q.updateByIdAndWellId(
            row.id,
            wellB,
            { inclination_deg: 90 },
            tx,
          ),
        ).toBeUndefined();
        expect(await q.deleteByIdAndWellId(row.id, wellB, tx)).toBeUndefined();
        const patch = {
          inclination_deg: 90,
          well_id: wellB,
          id: crypto.randomUUID(),
          created_at: new Date(0),
        };
        const updated = await q.updateByIdAndWellId(row.id, wellA, patch, tx);
        expect(updated).toEqual({
          ...row,
          inclination_deg: 90,
          updated_at: expect.any(Date),
        });
        expect(await q.deleteByIdAndWellId(row.id, wellA, tx)).toEqual(updated);
        expect(await q.findByIdAndWellId(row.id, wellA, tx)).toBeUndefined();
        expect(
          await q.updateByIdAndWellId(
            row.id,
            wellA,
            { inclination_deg: 90 },
            tx,
          ),
        ).toBeUndefined();
        expect(await q.deleteByIdAndWellId(row.id, wellA, tx)).toBeUndefined();
      });
    });

    it("orders stations by measured depth and permits equal depths in different wells", async () => {
      await withTestWells(context.database, async (tx, { wellA, wellB }) => {
        const q = context.queries.wellboreSurveyStationsQueries;
        const data = { md_m: 0, inclination_deg: 0, azimuth_deg: 0 };
        await q.create(wellA, { ...data, md_m: 300 }, tx);
        await q.create(wellA, data, tx);
        await q.create(wellA, { ...data, md_m: 100 }, tx);
        await q.create(wellB, data, tx);
        expect(
          (await q.findManyByWellId(wellA, tx)).map((row) => row.md_m),
        ).toEqual([0, 100, 300]);
        expect(
          (await q.findManyByWellId(wellB, tx)).map((row) => row.md_m),
        ).toEqual([0]);
      });
    });

    it("preserves duplicate measured-depth violations from PostgreSQL", async () => {
      await expectPostgresError(
        withTestWells(context.database, async (tx, { wellA }) => {
          const q = context.queries.wellboreSurveyStationsQueries;
          const data = { md_m: 0, inclination_deg: 0, azimuth_deg: 0 };
          await q.create(wellA, data, tx);
          await q.create(wellA, data, tx);
        }),
        "23505",
      );
    });

    it("preserves foreign key errors for nonexistent wells", async () => {
      await expectPostgresError(
        context.queries.wellboreSurveyStationsQueries.create(
          crypto.randomUUID(),
          { md_m: 0, inclination_deg: 0, azimuth_deg: 0 },
          context.database,
        ),
        "23503",
      );
    });

    it("preserves numeric overflow errors", async () => {
      await expectPostgresError(
        withTestWells(context.database, async (tx, { wellA }) => {
          await context.queries.wellboreSurveyStationsQueries.create(
            wellA,
            { md_m: 0, inclination_deg: 1000, azimuth_deg: 0 },
            tx,
          );
        }),
        "22003",
      );
    });

    it("preserves not-null errors when a caller bypasses the typed input contract", async () => {
      await expectPostgresError(
        withTestWells(context.database, async (tx, { wellA }) => {
          const invalid = { md_m: 0, azimuth_deg: 0 };
          await context.queries.wellboreSurveyStationsQueries.create(
            wellA,
            // @ts-expect-error Intentionally bypass the input contract to exercise PostgreSQL enforcement.
            invalid,
            tx,
          );
        }),
        "23502",
      );
    });
  },
);
