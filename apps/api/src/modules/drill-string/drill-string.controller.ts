import { Elysia } from "elysia";
import {
  drillStringAnnularResultSchema,
  drillStringCalculationSchema,
  drillStringCreateSchema,
  drillStringListQuerySchema,
  drillStringListResponseSchema,
  drillStringParamsSchema,
  drillStringSelectSchema,
  drillStringWellParamsSchema,
} from "validation";
import { z } from "zod";
import { serializeConfiguration, serializeDrillString } from "./drill-string.http";
import * as service from "./drill-string.service";
import * as calculations from "./drill-string.calculations";

const errorSchema = z.strictObject({ code: z.string(), message: z.string() });
const errors = { 400: errorSchema, 404: errorSchema, 409: errorSchema, 422: errorSchema, 500: errorSchema };
const tags = ["Drill String"];

export const drillStringController = new Elysia({
  name: "drill-string-controller",
  prefix: "/wells/:wellId/drill-string/configurations",
})
  .get("", async ({ params, query }) => {
    const page = await service.findPage(params.wellId, query);
    return { ...page, data: page.data.map(serializeConfiguration) };
  }, {
    params: drillStringWellParamsSchema,
    query: drillStringListQuerySchema,
    response: { 200: drillStringListResponseSchema, ...errors },
    detail: { tags, operationId: "listDrillStringConfigurations", summary: "List configuration snapshots", description: "Paginated history for one well, newest first. Archived parent records remain readable." },
  })
  .get("/:configurationId", async ({ params }) =>
    serializeDrillString(await service.findById(params.wellId, params.configurationId)), {
    params: drillStringParamsSchema,
    response: { 200: drillStringSelectSchema, ...errors },
    detail: { tags, operationId: "getDrillStringConfiguration", summary: "Read an immutable snapshot", description: "Components are ordered from surface to bottom. Missing diameters are null, not zero. No derived engineering volumes are returned." },
  })
  .get("/:configurationId/calculations", async ({ params }) =>
    calculations.calculateSnapshot(params.wellId, params.configurationId), {
    params: drillStringParamsSchema,
    response: { 200: drillStringCalculationSchema, ...errors },
    detail: { tags, operationId: "calculateDrillStringSnapshot", summary: "Calculate snapshot volumes and TFA", description: "Uniform tubular model only. Unknown tool geometry makes complete totals null; modeled subtotals are returned separately. No intermediate rounding." },
  })
  .get("/:configurationId/annular-preview", async ({ params }) =>
    calculations.calculateAnnularPreview(params.wellId, params.configurationId), {
    params: drillStringParamsSchema,
    response: { 200: drillStringAnnularResultSchema, ...errors },
    detail: { tags, operationId: "previewDrillStringAnnularVolume", summary: "Preview annular volume", description: "Current actual wellbore geometry, assuming the assembly begins at MD zero. Not a historical geometry snapshot or clearance certification. Missing, ambiguous or unmodeled intervals return null." },
  })
  .post("", async ({ params, body, status }) =>
    status(201, serializeDrillString(await service.create(params.wellId, body))), {
    parse: "json",
    params: drillStringWellParamsSchema,
    body: drillStringCreateSchema,
    response: { 201: drillStringSelectSchema, ...errors },
    detail: { tags, operationId: "createDrillStringConfiguration", summary: "Create a configuration", description: "Creates revision 1 with its ordered components, optional bit and nozzle groups in one transaction. Project and well must be available. A remainder length is permitted only at position 1 with a reference length." },
  })
  .post("/:configurationId/revisions", async ({ params, body, status }) =>
    status(201, serializeDrillString(await service.revise(params.wellId, params.configurationId, body))), {
    parse: "json",
    params: drillStringParamsSchema,
    body: drillStringCreateSchema,
    response: { 201: drillStringSelectSchema, ...errors },
    detail: { tags, operationId: "reviseDrillStringConfiguration", summary: "Create the next revision", description: "Send the full new snapshot. Previous snapshots remain unchanged. Only a revision without a successor can be revised; concurrent revisions return 409 for the losing request." },
  });
