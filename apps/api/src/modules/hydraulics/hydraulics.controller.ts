import { Elysia } from "elysia";
import { hydraulicsParamsSchema, hydraulicsPreviewSchema, hydraulicsResultSchema } from "validation";
import { z } from "zod";
import { preview } from "./hydraulics.service";

const error = z.strictObject({ code: z.string(), message: z.string() });
export const hydraulicsController = new Elysia({ name: "hydraulics-controller", prefix: "/wells/:wellId/hydraulics" })
  .post("/preview", ({ params, body }) => preview(params.wellId, body), {
    parse: "json", params: hydraulicsParamsSchema, body: hydraulicsPreviewSchema,
    response: { 200: hydraulicsResultSchema, 400: error, 404: error, 422: error, 500: error },
    detail: { tags: ["Hydraulics"], operationId: "previewHydraulics", summary: "Calculate an unsaved hydraulic preview", description: "Explicit well-scoped snapshots and current actual geometry. Empirical power-law screening model; not an operating limit or historical report. Missing inputs remain unknown." },
  });
