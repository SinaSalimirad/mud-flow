import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { wellListResponseSchema } from "validation";
import { projects, wells } from "../../../../db/schema";
import { withCommittedTestWells } from "../service-test-helpers";
import { type E2EContext, openE2EContext, parsedResponse } from "./e2e-helpers";

describe("well picker API through PostgreSQL", () => {
  let context: E2EContext;
  beforeAll(async () => {
    context = await openE2EContext();
  });
  afterAll(async () => {
    await context?.close();
  });

  async function list(page = 1, pageSize = 100) {
    return parsedResponse(
      await context.request(`/api/v1/wells?page=${page}&page_size=${pageSize}`),
      200,
      wellListResponseSchema,
    );
  }

  it("returns persisted well and project names with stable pagination", async () => {
    await withCommittedTestWells(
      context.database,
      async ({ wellA, wellB, projectId }) => {
        const [project] = await context.database
          .select()
          .from(projects)
          .where(eq(projects.id, projectId));
        if (!project) throw new Error("Missing project fixture");
        const all = await list();
        expect(all.data).toContainEqual({
          id: wellA,
          name: "Well A",
          project_name: project.name,
        });
        expect(all.data).toContainEqual({
          id: wellB,
          name: "Well B",
          project_name: project.name,
        });
        const collected: string[] = [];
        for (let page = 1; page <= all.data.length + 1; page++) {
          const result = await list(page, 1);
          expect(result.meta).toEqual({
            page,
            page_size: 1,
            has_next: page < all.data.length,
          });
          collected.push(...result.data.map((well) => well.id));
        }
        expect(collected).toEqual(all.data.map((well) => well.id));
        expect(new Set(collected).size).toBe(collected.length);
      },
    );
  });

  it("excludes archived wells and wells belonging to archived projects", async () => {
    await withCommittedTestWells(
      context.database,
      async ({ wellA, wellB, projectId }) => {
        await context.database
          .update(wells)
          .set({ archived_at: new Date() })
          .where(eq(wells.id, wellA));
        const first = await list();
        expect(first.data.some((well) => well.id === wellA)).toBe(false);
        expect(first.data.some((well) => well.id === wellB)).toBe(true);
        await context.database
          .update(projects)
          .set({ archived_at: new Date() })
          .where(eq(projects.id, projectId));
        const second = await list();
        expect(
          second.data.some((well) => well.id === wellA || well.id === wellB),
        ).toBe(false);
      },
    );
  });

  it("uses pagination defaults and returns an empty page beyond the results", async () => {
    const result = await parsedResponse(
      await context.request("/api/v1/wells"),
      200,
      wellListResponseSchema,
    );
    expect(result.meta.page).toBe(1);
    expect(result.meta.page_size).toBe(20);
    expect((await list(100_000)).data).toEqual([]);
  });

  it("rejects invalid and oversized pagination inputs", async () => {
    for (const query of [
      "page=0",
      "page=-1",
      "page=1.5",
      "page=abc",
      "page=100001",
      "page_size=0",
      "page_size=101",
      "page_size=1.5",
    ]) {
      expect((await context.request(`/api/v1/wells?${query}`)).status).toBe(
        422,
      );
    }
  });
});
