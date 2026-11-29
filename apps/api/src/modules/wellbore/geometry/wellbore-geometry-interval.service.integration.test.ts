import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { wellboreGeometryIntervalCreateSchema } from "validation";
import {
  openTestDatabase,
  type QueryTestContext,
  testDatabaseUrl,
  withTestWells,
} from "../tests/query-test-helpers";

const input = wellboreGeometryIntervalCreateSchema.parse({
  section_type: "liner",
  top_md_m: 100,
  bottom_md_m: 1000,
  outer_diameter_inch: 9.625,
  bore_diameter_inch: 8.625,
  linear_weight_lb_ft: 40,
  grade: "P110",
});

describe.skipIf(!testDatabaseUrl)(
  "wellbore-geometry-interval services (PostgreSQL)",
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
        const service = context.queries.wellboreGeometryIntervalsServices;
        expect(await service.findMany(wellA, tx)).toEqual([]);
        const row = await service.create(wellA, input, tx);
        expect(row.well_id).toBe(wellA);
        expect(await service.findById(wellA, row.id, tx)).toEqual(row);
        expect(await service.findMany(wellA, tx)).toEqual([row]);
        expect(await service.findMany(wellB, tx)).toEqual([]);
        const patch = {
          ...{ bottom_md_m: 1200 },
          well_id: wellB,
          id: crypto.randomUUID(),
          created_at: new Date(0),
        };
        const updated = await service.update(wellA, row.id, patch, tx);
        expect(updated).toEqual({
          ...row,
          ...{ bottom_md_m: 1200 },
          updated_at: expect.any(Date),
        });
        expect(await service.remove(wellA, row.id, tx)).toEqual(updated);
        expect(await service.findMany(wellA, tx)).toEqual([]);
        for (const operation of [
          () => service.findById(wellA, row.id, tx),
          () => service.update(wellA, row.id, { bottom_md_m: 1200 }, tx),
          () => service.remove(wellA, row.id, tx),
        ])
          await expect(operation()).rejects.toHaveProperty(
            "code",
            "GEOMETRY_INTERVAL_NOT_FOUND",
          );
      });
    });

    it("distinguishes nonexistent wells from empty wells and missing resources", async () => {
      await withTestWells(context.database, async (tx) => {
        const service = context.queries.wellboreGeometryIntervalsServices;
        const wellId = crypto.randomUUID();
        const recordId = crypto.randomUUID();
        for (const operation of [
          () => service.findMany(wellId, tx),
          () => service.findById(wellId, recordId, tx),
          () => service.create(wellId, input, tx),
          () => service.update(wellId, recordId, { bottom_md_m: 1200 }, tx),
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
        const service = context.queries.wellboreGeometryIntervalsServices;
        const row = await service.create(wellA, input, tx);
        for (const operation of [
          () => service.findById(wellB, row.id, tx),
          () => service.update(wellB, row.id, { bottom_md_m: 1200 }, tx),
          () => service.remove(wellB, row.id, tx),
        ])
          await expect(operation()).rejects.toHaveProperty(
            "code",
            "GEOMETRY_INTERVAL_NOT_FOUND",
          );
        expect(await service.findById(wellA, row.id, tx)).toEqual(row);
      });
    });

    it("rejects invalid merged engineering data and leaves the original record unchanged", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const service = context.queries.wellboreGeometryIntervalsServices;
        const row = await service.create(wellA, input, tx);
        await expect(
          service.update(wellA, row.id, { bottom_md_m: 50 }, tx),
        ).rejects.toHaveProperty("code", "INVALID_GEOMETRY_INTERVAL");
        expect(await service.findById(wellA, row.id, tx)).toEqual(row);
      });
    });

    it("preserves explicit null when clearing a nullable field", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const service = context.queries.wellboreGeometryIntervalsServices;
        const row = await service.create(wellA, input, tx);
        const cleared = await service.update(
          wellA,
          row.id,
          { grade: null },
          tx,
        );
        expect(cleared).toEqual({
          ...row,
          ...{ grade: null },
          updated_at: expect.any(Date),
        });
      });
    });

    it("rejects a liner-to-open-hole change until all populated tubular properties are cleared", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const service = context.queries.wellboreGeometryIntervalsServices;
        const row = await service.create(wellA, input, tx);
        await expect(
          service.update(wellA, row.id, { section_type: "open-hole" }, tx),
        ).rejects.toHaveProperty("code", "INVALID_GEOMETRY_INTERVAL");
        await expect(
          service.update(wellA, row.id, { bore_diameter_inch: 10 }, tx),
        ).rejects.toHaveProperty("code", "INVALID_GEOMETRY_INTERVAL");
        expect(await service.findById(wellA, row.id, tx)).toEqual(row);
        const transitioned = await service.update(
          wellA,
          row.id,
          {
            section_type: "open-hole",
            outer_diameter_inch: null,
            linear_weight_lb_ft: null,
            grade: null,
          },
          tx,
        );
        expect(transitioned).toEqual({
          ...row,
          section_type: "open-hole",
          outer_diameter_inch: null,
          linear_weight_lb_ft: null,
          grade: null,
          updated_at: expect.any(Date),
        });
      });
    });

    it("allows conductor, casing, liner, and nested intervals without prohibiting overlaps", async () => {
      await withTestWells(context.database, async (tx, { wellA }) => {
        const service = context.queries.wellboreGeometryIntervalsServices;
        for (const section_type of ["conductor", "casing", "liner"] as const) {
          await service.create(wellA, { ...input, section_type }, tx);
        }
        const openHole = await service.create(
          wellA,
          {
            section_type: "open-hole",
            top_md_m: 1000,
            bottom_md_m: 1500,
            bore_diameter_inch: 8.5,
          },
          tx,
        );
        const rows = await service.findMany(wellA, tx);
        expect(rows).toHaveLength(4);
        expect(rows.at(-1)).toEqual(openHole);
        expect(openHole.grade).toBeNull();
      });
    });
  },
);
