import { queryOptions } from "@tanstack/react-query";
import {
  type MudPitConfigurationCreate,
  mudPitCalculationSchema,
  mudPitConfigurationSelectSchema,
  mudPitListResponseSchema,
} from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export const mudPitKeys = {
  all: (wellId: string) => ["mud-pits", wellId] as const,
  list: (wellId: string, page: number) => ["mud-pits", wellId, "list", page] as const,
  detail: (wellId: string, id: string) => ["mud-pits", wellId, "detail", id] as const,
  calculation: (wellId: string, id: string) => ["mud-pits", wellId, "calculation", id] as const,
};

function configurations(wellId: string) {
  return getApi().api.v1.wells({ wellId })["mud-pits"].configurations;
}

export const mudPitApi = {
  list: (wellId: string, page: number) => queryOptions({
    queryKey: mudPitKeys.list(wellId, page),
    queryFn: async () => readResponse(
      await configurations(wellId).get({ query: { page, page_size: 20 } }),
      mudPitListResponseSchema,
    ),
  }),
  detail: (wellId: string, configurationId: string) => queryOptions({
    queryKey: mudPitKeys.detail(wellId, configurationId),
    queryFn: async () => readResponse(
      await configurations(wellId)({ configurationId }).get(), mudPitConfigurationSelectSchema,
    ),
  }),
  calculation: (wellId: string, configurationId: string) => queryOptions({
    queryKey: mudPitKeys.calculation(wellId, configurationId),
    queryFn: async () => readResponse(
      await configurations(wellId)({ configurationId }).calculations.get(), mudPitCalculationSchema,
    ),
  }),
  create: async (wellId: string, input: MudPitConfigurationCreate) =>
    readResponse(await configurations(wellId).post(input), mudPitConfigurationSelectSchema),
  revise: async (wellId: string, configurationId: string, input: MudPitConfigurationCreate) =>
    readResponse(await configurations(wellId)({ configurationId }).revisions.post(input), mudPitConfigurationSelectSchema),
};
