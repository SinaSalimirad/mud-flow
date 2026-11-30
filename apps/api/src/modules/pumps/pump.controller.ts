import { Elysia } from "elysia";
import { calculatePumpConfiguration } from "engineering";
import {
  pumpCalculationSchema,
  pumpConfigurationCreateSchema,
  pumpConfigurationSelectSchema,
  pumpListQuerySchema,
  pumpListResponseSchema,
  pumpParamsSchema,
  pumpWellParamsSchema,
} from "validation";
import { z } from "zod";
import { serializeConfiguration, serializePumpConfiguration } from "./pump.http";
import * as service from "./pump.service";

const error = z.strictObject({ code: z.string(), message: z.string() });
const errors = { 400: error, 404: error, 409: error, 422: error, 500: error };
const tags = ["Mud Pumps"];

export const pumpsController = new Elysia({
  name: "pumps-controller",
  prefix: "/wells/:wellId/pumps/configurations",
})
  .get("", async ({ params, query }) => {
    const result = await service.findPage(params.wellId, query);
    return { ...result, data: result.data.map(serializeConfiguration) };
  }, {
    params: pumpWellParamsSchema,
    query: pumpListQuerySchema,
    response: { 200: pumpListResponseSchema, ...errors },
    detail: { tags, operationId: "listPumpConfigurations", summary: "List immutable pump configurations" },
  })
  .get("/:configurationId", async ({ params }) =>
    serializePumpConfiguration(await service.findById(params.wellId, params.configurationId)), {
    params: pumpParamsSchema,
    response: { 200: pumpConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "getPumpConfiguration", summary: "Read pump configuration" },
  })
  .get("/:configurationId/calculations", async ({ params }) => {
    const snapshot = serializePumpConfiguration(await service.findById(params.wellId, params.configurationId));
    const input = pumpConfigurationCreateSchema.parse({
      name: snapshot.name,
      description: snapshot.description,
      standpipe_pressure_psi: snapshot.standpipe_pressure_psi,
      pumps: snapshot.pumps,
    });
    return calculatePumpConfiguration(input);
  }, {
    params: pumpParamsSchema,
    response: { 200: pumpCalculationSchema, ...errors },
    detail: { tags, operationId: "calculatePumpOutput", summary: "Calculate nominal output and flow", description: "US gallons, litres and petroleum barrels. Duplex assumes a conventional double-acting design; missing rod size or unknown operating state yields unknown results. Measured output takes precedence." },
  })
  .post("", async ({ params, body, status }) =>
    status(201, serializePumpConfiguration(await service.create(params.wellId, body))), {
    parse: "json",
    params: pumpWellParamsSchema,
    body: pumpConfigurationCreateSchema,
    response: { 201: pumpConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "createPumpConfiguration", summary: "Create pump snapshot" },
  })
  .post("/:configurationId/revisions", async ({ params, body, status }) =>
    status(201, serializePumpConfiguration(await service.revise(params.wellId, params.configurationId, body))), {
    parse: "json",
    params: pumpParamsSchema,
    body: pumpConfigurationCreateSchema,
    response: { 201: pumpConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "revisePumpConfiguration", summary: "Create next revision", description: "Full replacement snapshot; only the chain tip may be revised. Archived parent writes are rejected." },
  });
