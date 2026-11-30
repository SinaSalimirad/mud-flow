import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { z } from "zod";
import { withCommittedTestWells } from "../service-test-helpers";
import {
  type E2EContext,
  errorResponse,
  openE2EContext,
  programInput,
  resourcePath,
} from "./e2e-helpers";

const documentedOperation = z.object({
  operationId: z.string(),
  description: z.string(),
  responses: z.record(z.string(), z.unknown()),
  requestBody: z
    .object({
      content: z.record(
        z.string(),
        z.object({ schema: z.record(z.string(), z.unknown()) }),
      ),
    })
    .optional(),
});
const documentedPaths = z.object({
  paths: z.record(z.string(), z.record(z.string(), documentedOperation)),
  security: z.unknown().optional(),
});

describe("runtime and OpenAPI agreement", () => {
  let context: E2EContext;
  beforeAll(async () => {
    context = await openE2EContext();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("matches every documented operation to the real registered route", async () => {
    const response = await context.request("/openapi/json");
    expect(response.status).toBe(200);
    const document = documentedPaths.parse(await response.json());
    const described = Object.entries(document.paths)
      .flatMap(([path, operations]) =>
        Object.keys(operations).map(
          (method) => `${method.toUpperCase()} ${path}`,
        ),
      )
      .sort();
    const registered = context.app.routes
      .filter(
        (route) =>
          route.path === "/api/v1/wells" ||
          route.path.startsWith("/api/v1/wells/"),
      )
      .map(
        (route) => `${route.method} ${route.path.replace(/:([^/]+)/g, "{$1}")}`,
      )
      .sort();
    expect(described).toEqual(registered);
    expect(described).toHaveLength(16);
    expect(document.security).toBeUndefined();
  });

  it("keeps runtime decimal and nonempty-PATCH refinements stronger than generated JSON Schema", async () => {
    const document = documentedPaths.parse(
      await (await context.request("/openapi/json")).json(),
    );
    const path = "/api/v1/wells/{wellId}/geometry/program-sections";
    const create = z
      .object({
        properties: z.record(z.string(), z.record(z.string(), z.unknown())),
      })
      .parse(
        document.paths[path]?.post?.requestBody?.content["application/json"]
          ?.schema,
      );
    expect(
      create.properties.planned_hole_diameter_inch?.multipleOf,
    ).toBeUndefined();
    const patch =
      document.paths[`${path}/{sectionId}`]?.patch?.requestBody?.content[
        "application/json"
      ]?.schema;
    expect(patch?.minProperties).toBeUndefined();
    await withCommittedTestWells(context.database, async ({ wellA }) => {
      const actual = resourcePath(wellA, "geometry/program-sections");
      await errorResponse(
        await context.request(actual, "POST", {
          ...programInput,
          planned_hole_diameter_inch: 12.25001,
        }),
        422,
        "VALIDATION_ERROR",
      );
      await errorResponse(
        await context.request(`${actual}/${crypto.randomUUID()}`, "PATCH", {}),
        422,
        "VALIDATION_ERROR",
      );
    });
  });
});
