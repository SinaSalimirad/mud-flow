import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { wellboreGeometryProgramSectionCreateSchema } from "validation";
import {
  openTestDatabase,
  type QueryTestContext,
  testDatabaseUrl,
  withTestWells,
} from "../tests/query-test-helpers";

const input = wellboreGeometryProgramSectionCreateSchema.parse({
  planned_hole_diameter_inch: 12.25,
  planned_casing_od_inch: 9.625,
  planned_section_td_m: 1000,
});

describe.skipIf(!testDatabaseUrl)(
  "wellbore-geometry-program-section services (PostgreSQL)",
  () => {
    let context: QueryTestContext;
    beforeAll(async () => {
      context = await openTestDatabase();
    });
    afterAll(async () => {
      await context?.close();
    });

    it("performs well-scoped CRUD and preserves omitted engineering fields", async () => {
      await withTestWells(context.database, async (tx, { wellA, wellB }) => {
        const service = context.queries.wellboreGeometryProgramSectionsServices;
        expect(await service.findMany(wellA, tx)).toEqual([]);
        const row = await service.create(wellA, input, tx);
        expect(row.well_id).toBe(wellA);
        expect(await service.findById(wellA, row.id, tx)).toEqual(row);
        expect(await service.findMany(wellA, tx)).toEqual([row]);
        expect(await service.findMany(wellB, tx)).toEqual([]);
        const patch = {
          ...{ planned_section_td_m: 1200 },
          well_id: wellB,
          id: crypto.randomUUID(),
          created_at: new Date(0),
        };
        const updated = await service.update(wellA, row.id, patch, tx);
        expect(updated).toEqual({
          ...row,
          ...{ planned_section_td_m: 1200 },
          updated_at: expect.any(Date),
        });
        expect(await service.remove(wellA, row.id, tx)).toEqual(updated);
        expect(await service.findMany(wellA, tx)).toEqual([]);
        for (const operation of [
          () => service.findById(wellA, row.id, tx),
          () =>
            service.update(wellA, row.id, { planned_section_td_m: 1200 }, tx),
          () => service.remove(wellA, row.id, tx),
        ])
          await expect(operation()).rejects.toHaveProperty(
            "code",
            "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
          );
      });
    });

    it("distinguishes nonexistent wells from empty wells and missing resources", async () => {
      await withTestWells(context.database, async (tx) => {
        const service = context.queries.wellboreGeometryProgramSectionsServices;
        const wellId = crypto.randomUUID();
        const recordId = crypto.randomUUID();
        for (const operation of [
          () => service.findMany(wellId, tx),
          () => service.findById(wellId, recordId, tx),
          () => service.create(wellId, input, tx),
          () =>
            service.update(
              wellId,
              recordId,
              { planned_section_td_m: 1200 },
              tx,
            ),
          () => service.remove(wellId, recordId, tx),
        ])
          await expect(operation()).rejects.toHaveProperty(
            "code",
            "WELL_NOT_FOUND",
          );
      });
    });

    it("cannot read, update, or delete a resource through another existing well", async () => {
      await withTestWells(context.database, async (tx, { wellA, wellB }) => {
        const service = context.queries.wellboreGeometryProgramSectionsServices;
        const row = await service.create(wellA, input, tx);
        for (const operation of [
          () => service.findById(wellB, row.id, tx),
          () =>
            service.update(wellB, row.id, { planned_section_td_m: 1200 }, tx),
          () => service.remove(wellB, row.id, tx),
        ])
          await expect(operation()).rejects.toHaveProperty(
            "code",
            "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
          );
        expect(await service.findById(wellA, row.id, tx)).toEqual(row);
      });
    });

    it("rejects invalid merged engineering data and leaves the original record unchanged", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const service = context.queries.wellboreGeometryProgramSectionsServices;
        const row = await service.create(wellA, input, tx);
        await expect(
          service.update(
            wellA,
            row.id,
            { planned_hole_diameter_inch: 8.5 },
            tx,
          ),
        ).rejects.toHaveProperty("code", "INVALID_GEOMETRY_PROGRAM_SECTION");
        expect(await service.findById(wellA, row.id, tx)).toEqual(row);
      });
    });

    it("preserves explicit null when clearing a nullable field", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const service = context.queries.wellboreGeometryProgramSectionsServices;
        const row = await service.create(wellA, input, tx);
        const cleared = await service.update(
          wellA,
          row.id,
          { planned_casing_od_inch: null },
          tx,
        );
        expect(cleared).toEqual({
          ...row,
          ...{ planned_casing_od_inch: null },
          updated_at: expect.any(Date),
        });
      });
    });

    it("maps duplicate depths during create/update and rolls failed updates back", async () => {
      await withTestWells(context.database, async (tx, { wellA, wellB }) => {
        const service = context.queries.wellboreGeometryProgramSectionsServices;
        await service.create(wellA, input, tx);
        await service.create(wellB, input, tx);
        const second = await service.create(
          wellA,
          { ...input, planned_section_td_m: 2000 },
          tx,
        );
        await expect(
          service.update(
            wellA,
            second.id,
            { planned_section_td_m: input.planned_section_td_m },
            tx,
          ),
        ).rejects.toHaveProperty("code", "DUPLICATE_PLANNED_SECTION_DEPTH");
        expect(await service.findById(wellA, second.id, tx)).toEqual(second);
        // A savepoint keeps the fixture transaction usable after an intentionally failed INSERT.
        await expect(
          tx.transaction((nested) => service.create(wellA, input, nested)),
        ).rejects.toHaveProperty("code", "DUPLICATE_PLANNED_SECTION_DEPTH");
      });
    });

    it("retains depth ordering and remains independent of actual geometry", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const service = context.queries.wellboreGeometryProgramSectionsServices;
        await service.create(
          wellA,
          { ...input, planned_section_td_m: 2000 },
          tx,
        );
        await service.create(wellA, input, tx);
        expect(
          (await service.findMany(wellA, tx)).map(
            (row) => row.planned_section_td_m,
          ),
        ).toEqual([input.planned_section_td_m, 2000]);
        expect(
          await context.queries.wellboreGeometryIntervalsQueries.findManyByWellId(
            wellA,
            tx,
          ),
        ).toEqual([]);
      });
    });
  },
);
