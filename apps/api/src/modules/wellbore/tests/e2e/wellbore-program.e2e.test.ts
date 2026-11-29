import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import {
  wellboreGeometryProgramSectionListSchema,
  wellboreGeometryProgramSectionSelectSchema,
} from "validation";
import { wellboreGeometryProgramSections } from "../../../../db/schema";
import { withCommittedTestWells } from "../service-test-helpers";
import {
  type E2EContext,
  errorResponse,
  openE2EContext,
  parsedResponse,
  programInput,
  resourcePath,
} from "./e2e-helpers";

describe("program API through PostgreSQL", () => {
  let context: E2EContext;
  beforeAll(async () => {
    context = await openE2EContext();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("persists CRUD mutations, returns valid HTTP contracts, and preserves omitted fields", async () => {
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/program-sections");
      expect(
        await parsedResponse(
          await context.request(path),
          200,
          wellboreGeometryProgramSectionListSchema,
        ),
      ).toEqual([]);
      const created = await parsedResponse(
        await context.request(path, "POST", programInput),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(created.well_id).toBe(wellA);
      const [stored] = await context.database
        .select()
        .from(wellboreGeometryProgramSections)
        .where(eq(wellboreGeometryProgramSections.id, created.id));
      expect(JSON.parse(JSON.stringify(stored))).toEqual(created);
      expect(
        await parsedResponse(
          await context.request(`${path}/${created.id}`),
          200,
          wellboreGeometryProgramSectionSelectSchema,
        ),
      ).toEqual(created);
      expect(
        await parsedResponse(
          await context.request(path),
          200,
          wellboreGeometryProgramSectionListSchema,
        ),
      ).toEqual([created]);
      // Observe the real on-update hook without relying on a wall-clock delay.
      await context.database
        .update(wellboreGeometryProgramSections)
        .set({ updated_at: new Date(0) })
        .where(eq(wellboreGeometryProgramSections.id, created.id));
      const updated = await parsedResponse(
        await context.request(`${path}/${created.id}`, "PATCH", {
          planned_section_td_m: 2400,
        }),
        200,
        wellboreGeometryProgramSectionSelectSchema,
      );
      expect(updated).toEqual({
        ...created,
        ...{ planned_section_td_m: 2400 },
        updated_at: expect.any(String),
      });
      expect(Date.parse(updated.updated_at)).toBeGreaterThan(0);
      expect(updated.created_at).toBe(created.created_at);
      const [persisted] = await context.database
        .select()
        .from(wellboreGeometryProgramSections)
        .where(eq(wellboreGeometryProgramSections.id, created.id));
      expect(JSON.parse(JSON.stringify(persisted))).toEqual(updated);
      const cleared = await parsedResponse(
        await context.request(`${path}/${created.id}`, "PATCH", {
          planned_casing_od_inch: null,
        }),
        200,
        wellboreGeometryProgramSectionSelectSchema,
      );
      expect(cleared).toEqual({
        ...updated,
        ...{ planned_casing_od_inch: null },
        updated_at: expect.any(String),
      });
      const [storedNulls] = await context.database
        .select()
        .from(wellboreGeometryProgramSections)
        .where(eq(wellboreGeometryProgramSections.id, created.id));
      expect(JSON.parse(JSON.stringify(storedNulls))).toEqual(cleared);
      const deleted = await context.request(`${path}/${created.id}`, "DELETE");
      expect(deleted.status).toBe(204);
      expect(await deleted.text()).toBe("");
      expect(deleted.headers.get("content-type")).toBeNull();
      expect(
        await context.database
          .select()
          .from(wellboreGeometryProgramSections)
          .where(eq(wellboreGeometryProgramSections.id, created.id)),
      ).toEqual([]);
      for (const [method, body] of [
        ["GET", undefined],
        ["PATCH", { planned_section_td_m: 2400 }],
        ["DELETE", undefined],
      ] as const) {
        await errorResponse(
          await context.request(`${path}/${created.id}`, method, body),
          404,
          "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
        );
      }
    });
  });

  it("enforces well relationships and leaves rows unchanged after failed cross-well operations", async () => {
    await withCommittedTestWells(context.database, async ({ wellA, wellB }) => {
      const pathA = resourcePath(wellA, "geometry/program-sections");
      const pathB = resourcePath(wellB, "geometry/program-sections");
      const row = await parsedResponse(
        await context.request(pathA, "POST", programInput),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      expect(
        await parsedResponse(
          await context.request(pathB),
          200,
          wellboreGeometryProgramSectionListSchema,
        ),
      ).toEqual([]);
      for (const [method, body] of [
        ["GET", undefined],
        ["PATCH", { planned_section_td_m: 2400 }],
        ["DELETE", undefined],
      ] as const) {
        await errorResponse(
          await context.request(`${pathB}/${row.id}`, method, body),
          404,
          "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
        );
      }
      await errorResponse(
        await context.request(`${pathA}/${row.id}`, "PATCH", {
          well_id: wellB,
        }),
        422,
        "VALIDATION_ERROR",
      );
      expect(
        await parsedResponse(
          await context.request(`${pathA}/${row.id}`),
          200,
          wellboreGeometryProgramSectionSelectSchema,
        ),
      ).toEqual(row);
      const [persisted] = await context.database
        .select()
        .from(wellboreGeometryProgramSections)
        .where(eq(wellboreGeometryProgramSections.id, row.id));
      expect(JSON.parse(JSON.stringify(persisted))).toEqual(row);
    });
  });

  it("distinguishes missing wells and rejects immutable, unknown, and empty mutations", async () => {
    const missing = resourcePath(
      crypto.randomUUID(),
      "geometry/program-sections",
    );
    const id = crypto.randomUUID();
    for (const [url, method, body] of [
      [missing, "GET", undefined],
      [missing, "POST", programInput],
      [`${missing}/${id}`, "GET", undefined],
      [`${missing}/${id}`, "PATCH", { planned_section_td_m: 2400 }],
      [`${missing}/${id}`, "DELETE", undefined],
    ] as const)
      await errorResponse(
        await context.request(url, method, body),
        404,
        "WELL_NOT_FOUND",
      );
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const path = resourcePath(wellA, "geometry/program-sections");
      const row = await parsedResponse(
        await context.request(path, "POST", programInput),
        201,
        wellboreGeometryProgramSectionSelectSchema,
      );
      await errorResponse(
        await context.request(`${path}/${row.id}`, "PATCH", {}),
        422,
        "VALIDATION_ERROR",
      );
      for (const field of [
        "id",
        "well_id",
        "created_at",
        "updated_at",
        "unknown",
        "tvd_m",
        "dls",
        "northing",
        "easting",
      ]) {
        await errorResponse(
          await context.request(path, "POST", {
            ...programInput,
            [field]: "unexpected",
          }),
          422,
          "VALIDATION_ERROR",
        );
        await errorResponse(
          await context.request(`${path}/${row.id}`, "PATCH", {
            ...{ planned_section_td_m: 2400 },
            [field]: "unexpected",
          }),
          422,
          "VALIDATION_ERROR",
        );
      }
      const [persisted] = await context.database
        .select()
        .from(wellboreGeometryProgramSections)
        .where(eq(wellboreGeometryProgramSections.id, row.id));
      expect(JSON.parse(JSON.stringify(persisted))).toEqual(row);
    });
  });
});
