import { queryOptions } from "@tanstack/react-query";
import { type InventoryGridQuery, type InventoryGridSave, inventoryGridResponseSchema, inventoryGridSavedSchema } from "validation";
import { type InventoryAnalyticsQuery, type InventoryProductCreate, type InventoryMovementCreate, inventoryProductsResponseSchema, inventoryProductSchema, inventoryMovementsResponseSchema, inventoryMovementSchema, inventoryAnalyticsResponseSchema } from "validation";
import { getApi, readResponse } from "@/lib/api-client";

const root = (wellId: string) => ["inventory", wellId] as const;
export const inventoryKeys = { all: root };
const endpoint = (wellId: string) => getApi().api.v1.wells({ wellId }).inventory;
export const inventoryApi = {
  dailyGrid: (wellId: string, input: InventoryGridQuery) => queryOptions({
    queryKey: [...root(wellId), "daily-grid", input],
    queryFn: async () => readResponse(await endpoint(wellId)["daily-grid"].get({ query: input }), inventoryGridResponseSchema),
  }),
  saveGrid: async (wellId: string, input: InventoryGridSave) =>
    readResponse(await endpoint(wellId)["daily-grid"].post(input), inventoryGridSavedSchema),
  products: (wellId: string, page: number) => queryOptions({
    queryKey: [...root(wellId), "products", page],
    queryFn: async () => readResponse(await endpoint(wellId).products.get({ query: { page, page_size: 20 } }), inventoryProductsResponseSchema),
  }),
  movements: (wellId: string, page: number, productId?: string) => queryOptions({
    queryKey: [...root(wellId), "movements", page, productId],
    queryFn: async () => readResponse(await endpoint(wellId).movements.get({ query: { page, page_size: 20, product_id: productId } }), inventoryMovementsResponseSchema),
  }),
  analytics: (wellId: string, input: InventoryAnalyticsQuery) => queryOptions({
    queryKey: [...root(wellId), "analytics", input],
    queryFn: async () => readResponse(await endpoint(wellId).analytics.get({ query: input }), inventoryAnalyticsResponseSchema),
  }),
  createProduct: async (wellId: string, input: InventoryProductCreate) =>
    readResponse(await endpoint(wellId).products.post(input), inventoryProductSchema),
  createMovement: async (wellId: string, input: InventoryMovementCreate) =>
    readResponse(await endpoint(wellId).movements.post(input), inventoryMovementSchema),
};
