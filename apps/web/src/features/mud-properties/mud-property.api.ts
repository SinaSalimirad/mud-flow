import { queryOptions } from "@tanstack/react-query";
import {
  type MudPropertyConfigurationCreate,
  mudPropertyCalculationSchema,
  mudPropertyConfigurationSelectSchema,
  mudPropertyListResponseSchema,
} from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export const mudPropertyKeys = {
  all: (wellId: string) => ["mud-properties", wellId] as const,
  list: (wellId: string, page: number) => ["mud-properties", wellId, "list", page] as const,
  detail: (wellId: string, id: string) => ["mud-properties", wellId, "detail", id] as const,
  calculation: (wellId: string, id: string) => ["mud-properties", wellId, "calculation", id] as const,
};

function configurations(wellId: string) {
  return getApi().api.v1.wells({ wellId })["mud-properties"].configurations;
}

export const mudPropertyApi = {
  list: (wellId: string, page: number) => queryOptions({
    queryKey: mudPropertyKeys.list(wellId, page),
    queryFn: async () => readResponse(
      await configurations(wellId).get({ query: { page, page_size: 20 } }),
      mudPropertyListResponseSchema,
    ),
  }),
  detail: (wellId: string, configurationId: string) => queryOptions({
    queryKey: mudPropertyKeys.detail(wellId, configurationId),
    queryFn: async () => readResponse(
      await configurations(wellId)({ configurationId }).get(), mudPropertyConfigurationSelectSchema,
    ),
  }),
  calculation: (wellId: string, configurationId: string) => queryOptions({
    queryKey: mudPropertyKeys.calculation(wellId, configurationId),
    queryFn: async () => readResponse(
      await configurations(wellId)({ configurationId }).calculations.get(), mudPropertyCalculationSchema,
    ),
  }),
  create: async (wellId: string, input: MudPropertyConfigurationCreate) =>
    readResponse(await configurations(wellId).post(input), mudPropertyConfigurationSelectSchema),
  revise: async (wellId: string, configurationId: string, input: MudPropertyConfigurationCreate) =>
    readResponse(await configurations(wellId)({ configurationId }).revisions.post(input), mudPropertyConfigurationSelectSchema),
};
