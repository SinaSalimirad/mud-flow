import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import {
  wellboreGeometryIntervalSelectSchema,
  wellboreGeometryProgramSectionListSchema,
  wellboreGeometryProgramSectionSelectSchema,
} from "validation";
import { wellboreGeometryProgramSections } from "../../../../db/schema";
import { withCommittedTestWells } from "../service-test-helpers";
import {
  type E2EContext,
  errorResponse,
  geometryInput,
  openE2EContext,
  parsedResponse,
  programInput,
  resourcePath,
} from "./e2e-helpers";

describe("planned geometry engineering through HTTP", () => {
  let context: E2EContext;
  beforeAll(async () => {
    context = await openE2EContext();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("orders planned depths, preserves unspecified casing, and isolates uniqueness to each well", async () => {
    await withCommittedTestWells(context.database, async ({ wellA, wellB }) => {
      const path = resourcePath(wellA, "geometry/program-sections");
      for (const planned_section_td_m of [3000, 1000, 2000]) {
        await parsedResponse(
          await context.request(path, "POST", {
            planned_hole_diameter_inch: 12.25,
            planned_section_td_m,
          }),
          201,
          wellboreGeometryProgramSectionSelectSchema,
        );
      }
      const rows = await parsedResponse(
        await context.request(path),
        200,
        wellboreGeometryProgramSectionListSchema,
      );
      expect(rows.map((row) => row.planned_section_td_m)).toEqual([
        1000, 2000, 3000,
      ]);
      expect(rows.every((row) => row.planned_casing_od_inch === null)).toBe(
        true,
      );
      await errorResponse(
        await context.request(path, "POST", {
          ...programInput,
          planned_section_td_m: 1000,
        }),
        409,
        "DUPLICATE_PLANNED_SECTION_DEPTH",
      );
      await parsedResponse(
        await context.request(
          resourcePath(wellB, "geometry/program-sections"),
          "POST",
          { ...programInput, planned_section_td_m: 1000 },
        ),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      expect(
        await context.database
          .select()
          .from(wellboreGeometryProgramSections)
          .where(eq(wellboreGeometryProgramSections.well_id, wellA)),
      ).toHaveLength(3);
    });
  });

  it("rejects invalid planned dimensions and validates both directions of merged diameter changes", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/program-sections");
      for (const patch of [
        { planned_hole_diameter_inch: 0 },
        { planned_casing_od_inch: -1 },
        { planned_casing_od_inch: 12.25 },
        { planned_casing_od_inch: 13 },
        { planned_section_td_m: 0 },
        { planned_section_td_m: -1 },
        { planned_hole_diameter_inch: 12.25001 },
        { planned_section_td_m: 2300.001 },
      ])
        await errorResponse(
          await context.request(path, "POST", { ...programInput, ...patch }),
          422,
          "VALIDATION_ERROR",
        );
      const row = await parsedResponse(
        await context.request(path, "POST", programInput),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      for (const patch of [
        { planned_hole_diameter_inch: 8.5 },
        { planned_casing_od_inch: 13 },
      ]) {
        await errorResponse(
          await context.request(`${path}/${row.id}`, "PATCH", patch),
          422,
          "INVALID_GEOMETRY_PROGRAM_SECTION",
        );
        const [stored] = await context.database
          .select()
          .from(wellboreGeometryProgramSections)
          .where(eq(wellboreGeometryProgramSections.id, row.id));
        expect(JSON.parse(JSON.stringify(stored))).toEqual(row);
      }
    });
  });

  it("does not change actual geometry during planned creation, update, or deletion", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const actualPath = resourcePath(wellA, "geometry/intervals");
      const actual = await parsedResponse(
        await context.request(actualPath, "POST", geometryInput),
        201,
        wellboreGeometryIntervalSelectSchema,
      );
      const path = resourcePath(wellA, "geometry/program-sections");
      const planned = await parsedResponse(
        await context.request(path, "POST", programInput),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      await parsedResponse(
        await context.request(`${path}/${planned.id}`, "PATCH", {
          planned_casing_od_inch: null,
        }),
        200,
        wellboreGeometryProgramSectionSelectSchema,
      );
      expect(
        (await context.request(`${path}/${planned.id}`, "DELETE")).status,
      ).toBe(204);
      expect(
        await parsedResponse(
          await context.request(`${actualPath}/${actual.id}`),
          200,
          wellboreGeometryIntervalSelectSchema,
        ),
      ).toEqual(actual);
    });
  });
});
