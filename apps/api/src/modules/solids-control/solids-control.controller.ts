import { Elysia } from "elysia";
import { summarizeSolidsControl } from "engineering";
import {
  solidsControlSummaryResultSchema,
  solidsControlConfigurationCreateSchema,
  solidsControlConfigurationSelectSchema,
  solidsControlListQuerySchema,
  solidsControlListResponseSchema,
  solidsControlParamsSchema,
  solidsControlWellParamsSchema,
} from "validation";
import { z } from "zod";
import { serializeConfiguration, serializeSolidsControlConfiguration } from "./solids-control.http";
import * as service from "./solids-control.service";

const error = z.strictObject({ code: z.string(), message: z.string() });
const errors = { 400: error, 404: error, 409: error, 422: error, 500: error };
const tags = ["Solids Control"];

export const solidsControlController = new Elysia({
  name: "solids-control-controller",
  prefix: "/wells/:wellId/solids-control/configurations",
})
  .get("", async ({ params, query }) => {
    const result = await service.findPage(params.wellId, query);
    return { ...result, data: result.data.map(serializeConfiguration) };
  }, {
    params: solidsControlWellParamsSchema,
    query: solidsControlListQuerySchema,
    response: { 200: solidsControlListResponseSchema, ...errors },
    detail: { tags, operationId: "listSolidsControlConfigurations", summary: "List immutable solids control configurations" },
  })
  .get("/:configurationId", async ({ params }) =>
    serializeSolidsControlConfiguration(await service.findById(params.wellId, params.configurationId)), {
    params: solidsControlParamsSchema,
    response: { 200: solidsControlConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "getSolidsControlConfiguration", summary: "Read solids control configuration" },
  })
  .get("/:configurationId/calculations", async ({ params }) => {
    const snapshot = serializeSolidsControlConfiguration(await service.findById(params.wellId, params.configurationId));
    const input = solidsControlConfigurationCreateSchema.parse({
      name: snapshot.name,
      description: snapshot.description,
        equipment: snapshot.equipment,
    });
    return summarizeSolidsControl(input);
  }, {
    params: solidsControlParamsSchema,
    response: { 200: solidsControlSummaryResultSchema, ...errors },
    detail: { tags, operationId: "summarizeSolidsControlUsage", summary: "Summarize recorded equipment hours", description: "Equipment-hours and cumulative hours. Missing inputs remain unknown. No separation efficiency is estimated." },
  })
  .post("", async ({ params, body, status }) =>
    status(201, serializeSolidsControlConfiguration(await service.create(params.wellId, body))), {
    parse: "json",
    params: solidsControlWellParamsSchema,
    body: solidsControlConfigurationCreateSchema,
    response: { 201: solidsControlConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "createSolidsControlConfiguration", summary: "Create solids control snapshot" },
  })
  .post("/:configurationId/revisions", async ({ params, body, status }) =>
    status(201, serializeSolidsControlConfiguration(await service.revise(params.wellId, params.configurationId, body))), {
    parse: "json",
    params: solidsControlParamsSchema,
    body: solidsControlConfigurationCreateSchema,
    response: { 201: solidsControlConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "reviseSolidsControlConfiguration", summary: "Create next revision", description: "Full replacement snapshot; only the chain tip may be revised. Archived parent writes are rejected." },
  });
