import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { sql } from "drizzle-orm";
import {
  expectPostgresError,
  openTestDatabase,
  type QueryTestContext,
} from "./query-test-helpers";
import {
  runBlockedPatch,
  withCommittedTestWells,
} from "./service-test-helpers";

describe("PostgreSQL row lock scope and lifetime", () => {
  let context: QueryTestContext;
  beforeAll(async () => {
    context = await openTestDatabase();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("blocks a same-row lock until commit under READ COMMITTED", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const queries = context.queries.wellboreSurveyStationsQueries;
      const row = await queries.create(
        wellA,
        { md_m: 0, inclination_deg: 0, azimuth_deg: 0 },
        context.database,
      );
      const isolation = await context.database.execute<{
        transaction_isolation: string;
      }>(sql`SHOW transaction_isolation`);
      expect(isolation.rows[0]?.transaction_isolation).toBe("read committed");
      const outcome = await runBlockedPatch(
        context.database,
        (tx) => queries.findByIdAndWellIdForUpdate(row.id, wellA, tx),
        async () => {},
        () =>
          context.database.transaction((tx) =>
            queries.findByIdAndWellIdForUpdate(row.id, wellA, tx),
          ),
      );
      expect(outcome.status).toBe("fulfilled");
      if (outcome.status === "fulfilled") expect(outcome.value).toEqual(row);
    });
  });

  it("lets an unrelated row update while another row is locked and rejects conflicting NOWAIT locks", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const query = context.queries.wellboreSurveyStationsQueries;
      const a = await query.create(
        wellA,
        { md_m: 0, inclination_deg: 0, azimuth_deg: 0 },
        context.database,
      );
      const b = await query.create(
        wellA,
        { md_m: 100, inclination_deg: 0, azimuth_deg: 0 },
        context.database,
      );
      await context.database.transaction(async (holder) => {
        await query.findByIdAndWellIdForUpdate(a.id, wellA, holder);
        await expectPostgresError(
          context.database.transaction(async (other) => {
            await other.execute(
              sql`SELECT id FROM wellbore_survey_stations WHERE id = ${a.id} FOR UPDATE NOWAIT`,
            );
          }),
          "55P03",
        );
        const updated =
          await context.queries.wellboreSurveyStationsServices.update(
            wellA,
            b.id,
            { inclination_deg: 120 },
            context.database,
          );
        expect(updated.inclination_deg).toBe(120);
      });
      expect(
        (await query.findByIdAndWellId(a.id, wellA, context.database))
          ?.inclination_deg,
      ).toBe(0);
    });
  });

  it("releases the row lock after rollback and preserves the original measurement", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const query = context.queries.wellboreSurveyStationsQueries;
      const row = await query.create(
        wellA,
        { md_m: 0, inclination_deg: 0, azimuth_deg: 0 },
        context.database,
      );
      const rollback = new Error("Intentional transaction rollback");
      await expect(
        context.database.transaction(async (tx) => {
          await query.findByIdAndWellIdForUpdate(row.id, wellA, tx);
          await query.updateByIdAndWellId(
            row.id,
            wellA,
            { inclination_deg: 120 },
            tx,
          );
          throw rollback;
        }),
      ).rejects.toBe(rollback);
      await context.database.transaction(async (tx) => {
        const result = await tx.execute<{ inclination_deg: string }>(
          sql`SELECT inclination_deg FROM wellbore_survey_stations WHERE id = ${row.id} FOR UPDATE NOWAIT`,
        );
        expect(Number(result.rows[0]?.inclination_deg)).toBe(0);
      });
    });
  });
});
