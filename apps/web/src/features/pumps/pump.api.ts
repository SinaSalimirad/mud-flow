import { queryOptions } from "@tanstack/react-query";
import {
  type PumpConfigurationCreate,
  pumpCalculationSchema,
  pumpConfigurationSelectSchema,
  pumpListResponseSchema,
} from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export const pumpKeys = {
  all: (wellId: string) => ["pumps", wellId] as const,
  list: (wellId: string, page: number) => ["pumps", wellId, "list", page] as const,
  detail: (wellId: string, id: string) => ["pumps", wellId, "detail", id] as const,
  calculation: (wellId: string, id: string) => ["pumps", wellId, "calculation", id] as const,
};

function configurations(wellId: string) {
  return getApi().api.v1.wells({ wellId }).pumps.configurations;
}

export const pumpApi = {
  list: (wellId: string, page: number) => queryOptions({
    queryKey: pumpKeys.list(wellId, page),
    queryFn: async () => readResponse(
      await configurations(wellId).get({ query: { page, page_size: 20 } }),
      pumpListResponseSchema,
    ),
  }),
  detail: (wellId: string, configurationId: string) => queryOptions({
    queryKey: pumpKeys.detail(wellId, configurationId),
    queryFn: async () => readResponse(
      await configurations(wellId)({ configurationId }).get(), pumpConfigurationSelectSchema,
    ),
  }),
  calculation: (wellId: string, configurationId: string) => queryOptions({
    queryKey: pumpKeys.calculation(wellId, configurationId),
    queryFn: async () => readResponse(
      await configurations(wellId)({ configurationId }).calculations.get(), pumpCalculationSchema,
    ),
  }),
  create: async (wellId: string, input: PumpConfigurationCreate) =>
    readResponse(await configurations(wellId).post(input), pumpConfigurationSelectSchema),
  revise: async (wellId: string, configurationId: string, input: PumpConfigurationCreate) =>
    readResponse(await configurations(wellId)({ configurationId }).revisions.post(input), pumpConfigurationSelectSchema),
};
