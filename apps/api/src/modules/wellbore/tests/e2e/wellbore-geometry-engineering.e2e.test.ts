import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import {
  wellboreGeometryIntervalListSchema,
  wellboreGeometryIntervalSelectSchema,
} from "validation";
import { wellboreGeometryIntervals } from "../../../../db/schema";
import { withCommittedTestWells } from "../service-test-helpers";
import {
  type E2EContext,
  errorResponse,
  geometryInput,
  openE2EContext,
  parsedResponse,
  resourcePath,
} from "./e2e-helpers";

describe("actual geometry engineering through HTTP", () => {
  let context: E2EContext;
  beforeAll(async () => {
    context = await openE2EContext();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("persists all section types, nested intervals, fractional diameters, and deterministic depth ties", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/intervals");
      const inputs = [
        {
          ...geometryInput,
          section_type: "liner",
          top_md_m: 500,
          bottom_md_m: 1500,
        },
        {
          ...geometryInput,
          section_type: "casing",
          top_md_m: 0,
          bottom_md_m: 1000,
          bore_diameter_inch: 8.0625,
        },
        {
          ...geometryInput,
          section_type: "casing",
          top_md_m: 0,
          bottom_md_m: 1000,
          bore_diameter_inch: 8.0625,
        },
        {
          ...geometryInput,
          section_type: "conductor",
          top_md_m: 0,
          bottom_md_m: 100,
        },
        {
          section_type: "open-hole",
          top_md_m: 1500,
          bottom_md_m: 2000,
          bore_diameter_inch: 8.5,
        },
      ];
      const created = [];
      for (const input of inputs)
        created.push(
          await parsedResponse(
            await context.request(path, "POST", input),
            201,
            wellboreGeometryIntervalSelectSchema,
          ),
        );
      const rows = await parsedResponse(
        await context.request(path),
        200,
        wellboreGeometryIntervalListSchema,
      );
      const expected = [...created].sort(
        (a, b) =>
          a.top_md_m - b.top_md_m ||
          a.bottom_md_m - b.bottom_md_m ||
          a.id.localeCompare(b.id),
      );
      expect(rows).toEqual(expected);
      expect(
        rows
          .filter((row) => row.section_type === "casing")
          .map((row) => row.bore_diameter_inch),
      ).toEqual([8.0625, 8.0625]);
      expect(rows.at(-1)).toMatchObject({
        section_type: "open-hole",
        outer_diameter_inch: null,
        linear_weight_lb_ft: null,
        grade: null,
      });
      const stored = await context.database
        .select()
        .from(wellboreGeometryIntervals)
        .where(eq(wellboreGeometryIntervals.well_id, wellA));
      expect(stored).toHaveLength(5);
      expect(
        stored
          .filter((row) => row.section_type === "casing")
          .every(
            (row) =>
              row.outer_diameter_inch === 9.625 &&
              row.bore_diameter_inch === 8.0625,
          ),
      ).toBe(true);
    });
  });

  it("rejects invalid row-level engineering input before any record is inserted", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/intervals");
      for (const patch of [
        { top_md_m: -1 },
        { bottom_md_m: 1000 },
        { bottom_md_m: 900 },
        { bore_diameter_inch: 0 },
        { outer_diameter_inch: null },
        { outer_diameter_inch: 8.625 },
        { outer_diameter_inch: 8 },
        { linear_weight_lb_ft: 0 },
        { grade: " \t" },
        { grade: "X".repeat(51) },
        { section_type: "open-hole" },
        { top_md_m: 1000.001 },
        { bore_diameter_inch: 8.62501 },
        { linear_weight_lb_ft: 47.001 },
        { bottom_md_m: 1000000 },
        { top_md_m: "1000" },
        { top_md_m: true },
      ])
        await errorResponse(
          await context.request(path, "POST", { ...geometryInput, ...patch }),
          422,
          "VALIDATION_ERROR",
        );
      expect(
        await context.database
          .select()
          .from(wellboreGeometryIntervals)
          .where(eq(wellboreGeometryIntervals.well_id, wellA)),
      ).toEqual([]);
    });
  });

  it("rolls invalid merged PATCH states back and requires explicit clearing for open hole", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/intervals");
      const row = await parsedResponse(
        await context.request(path, "POST", geometryInput),
        201,
        wellboreGeometryIntervalSelectSchema,
      );
      for (const patch of [
        { bottom_md_m: 900 },
        { outer_diameter_inch: 8 },
        { section_type: "open-hole" },
      ]) {
        await errorResponse(
          await context.request(`${path}/${row.id}`, "PATCH", patch),
          422,
          "INVALID_GEOMETRY_INTERVAL",
        );
        const [unchanged] = await context.database
          .select()
          .from(wellboreGeometryIntervals)
          .where(eq(wellboreGeometryIntervals.id, row.id));
        expect(JSON.parse(JSON.stringify(unchanged))).toEqual(row);
      }
      const updated = await parsedResponse(
        await context.request(`${path}/${row.id}`, "PATCH", {
          section_type: "open-hole",
          outer_diameter_inch: null,
          linear_weight_lb_ft: null,
          grade: null,
        }),
        200,
        wellboreGeometryIntervalSelectSchema,
      );
      expect(updated.bore_diameter_inch).toBe(8.625);
      const [stored] = await context.database
        .select()
        .from(wellboreGeometryIntervals)
        .where(eq(wellboreGeometryIntervals.id, row.id));
      expect(JSON.parse(JSON.stringify(stored))).toEqual(updated);
    });
  });
});
