import { Elysia } from "elysia";
import { inventoryGridQuerySchema, inventoryGridResponseSchema, inventoryGridSaveSchema, inventoryGridSavedSchema } from "validation";
import { getDailyGrid, saveDailyGrid } from "./inventory-grid.service";
import { inventoryAnalyticsQuerySchema, inventoryAnalyticsResponseSchema, inventoryCostQuerySchema, inventoryCostSchema, inventoryMovementCreateSchema, inventoryMovementQuerySchema, inventoryMovementSchema, inventoryMovementsResponseSchema, inventoryPageSchema, inventoryProductCreateSchema, inventoryProductSchema, inventoryProductsResponseSchema, inventoryWellParamsSchema } from "validation";
import { z } from "zod";
import * as service from "./inventory.service";
import { consumptionAnalytics, costSummary } from "./inventory-analytics.service";

const error = z.strictObject({ code: z.string(), message: z.string() });
const errors = { 400: error, 404: error, 409: error, 422: error, 500: error };
const tags = ["Product & Inventory"];
export const inventoryController = new Elysia({ name: "inventory-controller", prefix: "/wells/:wellId/inventory" })
  .get("/daily-grid", ({ params, query }) => getDailyGrid(params.wellId, query), {
    params: inventoryWellParamsSchema, query: inventoryGridQuerySchema, response: { 200: inventoryGridResponseSchema, ...errors },
    detail: { tags, summary: "All well products and daily/section/month/well totals as of a report date" },
  })
  .post("/daily-grid", async ({ params, body, status }) => status(201, await saveDailyGrid(params.wellId, body)), {
    parse: "json", params: inventoryWellParamsSchema, body: inventoryGridSaveSchema, response: { 201: inventoryGridSavedSchema, ...errors },
    detail: { tags, summary: "Append daily grid entries atomically for one reporting section" },
  })
  .get("/products", ({ params, query }) => service.listProducts(params.wellId, query), {
    params: inventoryWellParamsSchema, query: inventoryPageSchema, response: { 200: inventoryProductsResponseSchema, ...errors }, detail: { tags, summary: "List the well product catalog" },
  })
  .post("/products", async ({ params, body, status }) => status(201, await service.createProduct(params.wellId, body)), {
    parse: "json", params: inventoryWellParamsSchema, body: inventoryProductCreateSchema, response: { 201: inventoryProductSchema, ...errors }, detail: { tags, summary: "Create an immutable product package definition" },
  })
  .get("/movements", ({ params, query }) => service.listMovements(params.wellId, query), {
    params: inventoryWellParamsSchema, query: inventoryMovementQuerySchema, response: { 200: inventoryMovementsResponseSchema, ...errors }, detail: { tags, summary: "List stock movements by product or date" },
  })
  .post("/movements", async ({ params, body, status }) => status(201, await service.createMovement(params.wellId, body)), {
    parse: "json", params: inventoryWellParamsSchema, body: inventoryMovementCreateSchema, response: { 201: inventoryMovementSchema, ...errors }, detail: { tags, summary: "Append a section-aware stock movement" },
  })
  .get("/analytics", ({ params, query }) => consumptionAnalytics(params.wellId, query), {
    params: inventoryWellParamsSchema, query: inventoryAnalyticsQuerySchema, response: { 200: inventoryAnalyticsResponseSchema, ...errors },
    detail: { tags, summary: "Monthly, section, total well or date-range consumption", description: "SQL totals per product, not per page; currency groups and unknown prices are preserved. Section scope supports unassigned." },
  })
  .get("/costs", ({ params, query }) => costSummary(params.wellId, query.from, query.to), {
    params: inventoryWellParamsSchema, query: inventoryCostQuerySchema, response: { 200: inventoryCostSchema, ...errors }, detail: { tags, summary: "Summarize known consumption costs by currency and date range" },
  });
