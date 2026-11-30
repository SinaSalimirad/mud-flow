import { Elysia } from "elysia";
import { calculateMudPits } from "engineering";
import {
  mudPitCalculationSchema,
  mudPitConfigurationCreateSchema,
  mudPitConfigurationSelectSchema,
  mudPitListQuerySchema,
  mudPitListResponseSchema,
  mudPitParamsSchema,
  mudPitWellParamsSchema,
} from "validation";
import { z } from "zod";
import { serializeConfiguration, serializeMudPitConfiguration } from "./mud-pit.http";
import * as service from "./mud-pit.service";

const error = z.strictObject({ code: z.string(), message: z.string() });
const errors = { 400: error, 404: error, 409: error, 422: error, 500: error };
const tags = ["Mud Pits"];

export const mudPitController = new Elysia({
  name: "mud-pit-controller",
  prefix: "/wells/:wellId/mud-pits/configurations",
})
  .get("", async ({ params, query }) => {
    const result = await service.findPage(params.wellId, query);
    return { ...result, data: result.data.map(serializeConfiguration) };
  }, {
    params: mudPitWellParamsSchema,
    query: mudPitListQuerySchema,
    response: { 200: mudPitListResponseSchema, ...errors },
    detail: { tags, operationId: "listMudPitConfigurations", summary: "List immutable mud pit configurations" },
  })
  .get("/:configurationId", async ({ params }) =>
    serializeMudPitConfiguration(await service.findById(params.wellId, params.configurationId)), {
    params: mudPitParamsSchema,
    response: { 200: mudPitConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "getMudPitConfiguration", summary: "Read mud pit configuration" },
  })
  .get("/:configurationId/calculations", async ({ params }) => {
    const snapshot = serializeMudPitConfiguration(await service.findById(params.wellId, params.configurationId));
    const input = mudPitConfigurationCreateSchema.parse({
      name: snapshot.name,
      description: snapshot.description,
      pits: snapshot.pits,
    });
    return calculateMudPits(input);
  }, {
    params: mudPitParamsSchema,
    response: { 200: mudPitCalculationSchema, ...errors },
    detail: { tags, operationId: "calculateMudPitVolumes", summary: "Calculate nominal surface volumes", description: "Surface capacity, fill, role volumes and mass. Missing inputs remain unknown; not a whole-system volume balance." },
  })
  .post("", async ({ params, body, status }) =>
    status(201, serializeMudPitConfiguration(await service.create(params.wellId, body))), {
    parse: "json",
    params: mudPitWellParamsSchema,
    body: mudPitConfigurationCreateSchema,
    response: { 201: mudPitConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "createMudPitConfiguration", summary: "Create mud pit snapshot" },
  })
  .post("/:configurationId/revisions", async ({ params, body, status }) =>
    status(201, serializeMudPitConfiguration(await service.revise(params.wellId, params.configurationId, body))), {
    parse: "json",
    params: mudPitParamsSchema,
    body: mudPitConfigurationCreateSchema,
    response: { 201: mudPitConfigurationSelectSchema, ...errors },
    detail: { tags, operationId: "reviseMudPitConfiguration", summary: "Create next revision", description: "Full replacement snapshot; only the chain tip may be revised. Archived parent writes are rejected." },
  });
