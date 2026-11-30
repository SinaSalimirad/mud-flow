import { Elysia } from "elysia";
import { calculateMudProperties } from "engineering";
import {
  mudPropertyCalculationSchema,
  mudPropertyConfigurationCreateSchema,
  mudPropertyConfigurationSelectSchema,
  mudPropertyListQuerySchema,
  mudPropertyListResponseSchema,
  mudPropertyParamsSchema,
  mudPropertyWellParamsSchema,
} from "validation";
import { z } from "zod";
import { serializeConfiguration, serializeMudPropertyConfiguration } from "./mud-property.http";
import * as service from "./mud-property.service";

const error = z.strictObject({ code: z.string(), message: z.string() });
const errors = { 400: error, 404: error, 409: error, 422: error, 500: error };
const tags = ["Mud Properties"];

export const mudPropertyController = new Elysia({
  name: "mud-property-controller",
  prefix: "/wells/:wellId/mud-properties/configurations",
})
  .get("", async ({ params, query }) => {
    const result = await service.findPage(params.wellId, query);
    return { ...result, data: result.data.map(serializeConfiguration) };
  }, {
    params: mudPropertyWellParamsSchema,
    query: mudPropertyListQuerySchema,
    response: { 200: mudPropertyListResponseSchema, ...errors },
    detail: { tags, operationId: "listMudPropertyConfigurations", summary: "List immutable mud property configurations" },
  })
  .get("/:configurationId", async ({ params }) =>
    serializeMudPropertyConfiguration(await service.findById(params.wellId, params.configurationId)), {
    params: mudPropertyParamsSchema,
    response: { 200: mudPropertyConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "getMudPropertyConfiguration", summary: "Read mud property configuration" },
  })
  .get("/:configurationId/calculations", async ({ params }) => {
    const snapshot = serializeMudPropertyConfiguration(await service.findById(params.wellId, params.configurationId));
    const input = mudPropertyConfigurationCreateSchema.parse({
      name: snapshot.name,
      description: snapshot.description,
      samples: snapshot.samples,
    });
    return calculateMudProperties(input);
  }, {
    params: mudPropertyParamsSchema,
    response: { 200: mudPropertyCalculationSchema, ...errors },
    detail: { tags, operationId: "calculateMudPropertyResults", summary: "Calculate sample rheology and retort diagnostics", description: "Per-sample PV, YP, apparent viscosity and oil/water ratio. Preserve negative results with diagnostic flags; missing readings remain unknown." },
  })
  .post("", async ({ params, body, status }) =>
    status(201, serializeMudPropertyConfiguration(await service.create(params.wellId, body))), {
    parse: "json",
    params: mudPropertyWellParamsSchema,
    body: mudPropertyConfigurationCreateSchema,
    response: { 201: mudPropertyConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "createMudPropertyConfiguration", summary: "Create mud property snapshot" },
  })
  .post("/:configurationId/revisions", async ({ params, body, status }) =>
    status(201, serializeMudPropertyConfiguration(await service.revise(params.wellId, params.configurationId, body))), {
    parse: "json",
    params: mudPropertyParamsSchema,
    body: mudPropertyConfigurationCreateSchema,
    response: { 201: mudPropertyConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "reviseMudPropertyConfiguration", summary: "Create next revision", description: "Full replacement snapshot; only the chain tip may be revised. Archived parent writes are rejected." },
  });
