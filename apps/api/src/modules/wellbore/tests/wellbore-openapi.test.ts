import { beforeAll, describe, expect, it } from "bun:test";
import {
  wellboreGeometryIntervalCreateSchema,
  wellboreGeometryProgramSectionCreateSchema,
  wellboreSurveyStationCreateSchema,
} from "validation";
import { z } from "zod";
import { openControllerTestApp } from "./controller-test-helpers";

// Validate the generated document's relevant structure without maintaining a second API schema.
const jsonSchema = z.record(z.string(), z.unknown());
const media = z.object({ schema: jsonSchema });
const operation = z.object({
  operationId: z.string().min(1),
  summary: z.string().min(1),
  description: z.string().min(1),
  tags: z.array(z.string()),
  parameters: z.array(
    z.object({
      name: z.string(),
      in: z.enum(["path", "query"]),
      required: z.boolean(),
      schema: jsonSchema,
    }),
  ),
  requestBody: z
    .object({ required: z.literal(true), content: z.record(z.string(), media) })
    .optional(),
  responses: z.record(
    z.string(),
    z.object({
      description: z.string(),
      content: z.record(z.string(), media).optional(),
    }),
  ),
  security: z.unknown().optional(),
});
const documentSchema = z.object({
  openapi: z.string().startsWith("3.1."),
  info: z.object({ title: z.string(), description: z.string() }),
  paths: z.record(z.string(), z.record(z.string(), operation)),
  security: z.unknown().optional(),
  components: z.object({ securitySchemes: z.unknown().optional() }).optional(),
});
const objectSchema = z.object({
  type: z.literal("object"),
  properties: z.record(z.string(), jsonSchema),
  required: z.array(z.string()).optional(),
  additionalProperties: z.boolean().optional(),
  examples: z.array(z.unknown()).optional(),
});

const resources = [
  {
    path: "geometry/intervals",
    parameter: "intervalId",
    operation: "GeometryInterval",
    tag: "Wellbore Geometry",
    create: wellboreGeometryIntervalCreateSchema,
    numeric: "bore_diameter_inch",
  },
  {
    path: "geometry/program-sections",
    parameter: "sectionId",
    operation: "GeometryProgramSection",
    tag: "Wellbore Geometry Program",
    create: wellboreGeometryProgramSectionCreateSchema,
    numeric: "planned_hole_diameter_inch",
  },
  {
    path: "survey-stations",
    parameter: "stationId",
    operation: "SurveyStation",
    tag: "Wellbore Survey",
    create: wellboreSurveyStationCreateSchema,
    numeric: "md_m",
  },
] as const;

describe("generated Wellbore OpenAPI document", () => {
  let context: Awaited<ReturnType<typeof openControllerTestApp>>;
  let document: z.infer<typeof documentSchema>;
  beforeAll(async () => {
    context = await openControllerTestApp();
    const response = await context.app.handle(
      new Request("http://localhost/openapi/json"),
    );
    expect(response.status).toBe(200);
    document = documentSchema.parse(await response.json());
  });

  it("serves the documentation UI and describes controlled unauthenticated development", async () => {
    const response = await context.app.handle(
      new Request("http://localhost/openapi"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(await response.text()).toContain("scalar");
    expect(document.info.title).toBe("MudFlow API");
    expect(document.info.description).toContain(
      "Authentication and authorization are not implemented",
    );
    expect(document.security).toBeUndefined();
    expect(document.components?.securitySchemes).toBeUndefined();
  });

  it("documents the well list and fifteen wellbore operations with unique operation IDs", () => {
    expect(Object.keys(document.paths)).toHaveLength(7);
    const operations = Object.values(document.paths).flatMap(Object.values);
    expect(operations).toHaveLength(16);
    expect(new Set(operations.map((entry) => entry.operationId)).size).toBe(16);
  });

  it("documents well selection with optional pagination query parameters", () => {
    const listing = document.paths["/api/v1/wells"]?.get;
    expect(listing?.operationId).toBe("listWells");
    expect(
      listing?.parameters.map((parameter) => parameter.name).sort(),
    ).toEqual(["page", "page_size"]);
    for (const parameter of listing?.parameters ?? []) {
      expect(parameter.in).toBe("query");
      expect(parameter.required).toBe(false);
    }
    const response = objectSchema.parse(
      listing?.responses["200"]?.content?.["application/json"]?.schema,
    );
    expect(response.properties.data?.type).toBe("array");
    expect(response.properties.meta?.type).toBe("object");
  });

  for (const resource of resources) {
    const base = `/api/v1/wells/{wellId}/${resource.path}`;
    const single = `${base}/{${resource.parameter}}`;

    it(`documents ${resource.path} methods, parameters, tags, and statuses`, () => {
      const collection = document.paths[base];
      const record = document.paths[single];
      expect(collection).toBeDefined();
      expect(record).toBeDefined();
      expect(Object.keys(collection ?? {}).sort()).toEqual(["get", "post"]);
      expect(Object.keys(record ?? {}).sort()).toEqual([
        "delete",
        "get",
        "patch",
      ]);
      const expected = [
        [collection?.get, `listWellbore${resource.operation}s`, "200"],
        [collection?.post, `createWellbore${resource.operation}`, "201"],
        [record?.get, `getWellbore${resource.operation}`, "200"],
        [record?.patch, `updateWellbore${resource.operation}`, "200"],
        [record?.delete, `deleteWellbore${resource.operation}`, "204"],
      ] as const;
      for (const [operation, id, success] of expected) {
        expect(operation?.operationId).toBe(id);
        expect(operation?.tags).toEqual([resource.tag]);
        expect(operation?.security).toBeUndefined();
        expect(operation?.responses[success]).toBeDefined();
        for (const code of ["400", "404", "422", "500"])
          expect(operation?.responses[code]).toBeDefined();
        for (const parameter of operation?.parameters ?? []) {
          expect(parameter.in).toBe("path");
          expect(parameter.required).toBe(true);
          expect(parameter.schema.format).toBe("uuid");
        }
      }
      expect(collection?.get?.parameters.map((entry) => entry.name)).toEqual([
        "wellId",
      ]);
      expect(record?.get?.parameters.map((entry) => entry.name).sort()).toEqual(
        ["wellId", resource.parameter].sort(),
      );
      expect(collection?.post?.responses["409"]).toBeDefined();
      expect(record?.patch?.responses["409"]).toBeDefined();
      expect(record?.delete?.responses["204"]?.content).toBeUndefined();
    });

    it(`documents strict JSON-only ${resource.path} bodies, optional PATCH fields, and valid examples`, () => {
      const post = document.paths[base]?.post;
      const patch = document.paths[single]?.patch;
      expect(Object.keys(post?.requestBody?.content ?? {})).toEqual([
        "application/json",
      ]);
      expect(Object.keys(patch?.requestBody?.content ?? {})).toEqual([
        "application/json",
      ]);
      const creation = objectSchema.parse(
        post?.requestBody?.content["application/json"]?.schema,
      );
      const update = objectSchema.parse(
        patch?.requestBody?.content["application/json"]?.schema,
      );
      expect(creation.additionalProperties).toBe(false);
      expect(update.additionalProperties).toBe(false);
      expect(update.required ?? []).toEqual([]);
      for (const field of ["id", "well_id", "created_at", "updated_at"]) {
        expect(creation.properties[field]).toBeUndefined();
        expect(update.properties[field]).toBeUndefined();
      }
      expect(creation.examples).toHaveLength(1);
      expect(resource.create.safeParse(creation.examples?.[0]).success).toBe(
        true,
      );
    });

    it(`documents ${resource.path} numeric fields, ISO timestamps, and array collections`, () => {
      const responseSchema =
        document.paths[single]?.get?.responses["200"]?.content?.[
          "application/json"
        ]?.schema;
      const record = objectSchema.parse(responseSchema);
      expect(record.properties[resource.numeric]?.type).toBe("number");
      expect(record.properties.created_at).toMatchObject({
        type: "string",
        format: "date-time",
      });
      expect(record.properties.updated_at).toMatchObject({
        type: "string",
        format: "date-time",
      });
      expect(record.required).toContain("id");
      expect(record.required).toContain("well_id");
      const list =
        document.paths[base]?.get?.responses["200"]?.content?.[
          "application/json"
        ]?.schema;
      expect(list?.type).toBe("array");
      expect(objectSchema.safeParse(list?.items).success).toBe(true);
    });
  }

  it("keeps optional casing and tubular fields optional in POST, but required-nullable in responses", () => {
    const program =
      document.paths["/api/v1/wells/{wellId}/geometry/program-sections"]?.post;
    const create = objectSchema.parse(
      program?.requestBody?.content["application/json"]?.schema,
    );
    expect(create.required).not.toContain("planned_casing_od_inch");
    expect(create.properties.planned_casing_od_inch?.type).toEqual([
      "number",
      "null",
    ]);
    const geometry =
      document.paths["/api/v1/wells/{wellId}/geometry/intervals"]?.post;
    const interval = objectSchema.parse(
      geometry?.requestBody?.content["application/json"]?.schema,
    );
    expect(interval.required).not.toContain("grade");
    expect(interval.required).not.toContain("linear_weight_lb_ft");
  });
});
