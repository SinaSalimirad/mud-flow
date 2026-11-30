import { Elysia } from "elysia";
import { dailyReportCreateSchema, dailyReportFinalizeSchema, dailyReportListSchema, dailyReportPageSchema, dailyReportParamsSchema, dailyReportSchema, dailyReportUpdateSchema, dailyReportWellParamsSchema } from "validation";
import { z } from "zod";
import * as service from "./daily-report.service";

const error = z.strictObject({ code: z.string(), message: z.string() });
const errors = { 400: error, 404: error, 409: error, 422: error, 500: error };
const tags = ["Daily Mud Reports"];
export const dailyReportsController = new Elysia({ name: "daily-reports-controller", prefix: "/wells/:wellId/daily-reports" })
  .get("", ({ params, query }) => service.list(params.wellId, query), {
    params: dailyReportWellParamsSchema, query: dailyReportPageSchema, response: { 200: dailyReportListSchema, ...errors }, detail: { tags, summary: "List daily reports" },
  })
  .get("/:reportId", ({ params }) => service.detail(params.wellId, params.reportId), {
    params: dailyReportParamsSchema, response: { 200: dailyReportSchema, ...errors }, detail: { tags, summary: "Read a captured report" },
  })
  .post("", async ({ params, body, status }) => status(201, await service.create(params.wellId, body)), {
    parse: "json", params: dailyReportWellParamsSchema, body: dailyReportCreateSchema, response: { 201: dailyReportSchema, ...errors }, detail: { tags, summary: "Create and capture a daily draft" },
  })
  .patch("/:reportId", ({ params, body }) => service.update(params.wellId, params.reportId, body), {
    parse: "json", params: dailyReportParamsSchema, body: dailyReportUpdateSchema, response: { 200: dailyReportSchema, ...errors }, detail: { tags, summary: "Replace draft inputs and refresh its captured sources" },
  })
  .post("/:reportId/finalize", ({ params, body }) => service.finalize(params.wellId, params.reportId, body), {
    parse: "json", params: dailyReportParamsSchema, body: dailyReportFinalizeSchema, response: { 200: dailyReportSchema, ...errors }, detail: { tags, summary: "Finalize the exact reviewed draft capture" },
  });
