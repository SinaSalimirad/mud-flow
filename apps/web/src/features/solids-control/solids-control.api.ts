import { queryOptions } from "@tanstack/react-query";
import {
  type SolidsControlConfigurationCreate,
  solidsControlSummaryResultSchema,
  solidsControlConfigurationSelectSchema,
  solidsControlListResponseSchema,
} from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export const solidsControlKeys = {
  all: (wellId: string) => ["solids-control", wellId] as const,
  list: (wellId: string, page: number) => ["solids-control", wellId, "list", page] as const,
  detail: (wellId: string, id: string) => ["solids-control", wellId, "detail", id] as const,
  calculation: (wellId: string, id: string) => ["solids-control", wellId, "calculation", id] as const,
};

function configurations(wellId: string) {
  return getApi().api.v1.wells({ wellId })["solids-control"].configurations;
}

export const solidsControlApi = {
  list: (wellId: string, page: number) => queryOptions({
    queryKey: solidsControlKeys.list(wellId, page),
    queryFn: async () => readResponse(
      await configurations(wellId).get({ query: { page, page_size: 20 } }),
      solidsControlListResponseSchema,
    ),
  }),
  detail: (wellId: string, configurationId: string) => queryOptions({
    queryKey: solidsControlKeys.detail(wellId, configurationId),
    queryFn: async () => readResponse(
      await configurations(wellId)({ configurationId }).get(), solidsControlConfigurationSelectSchema,
    ),
  }),
  calculation: (wellId: string, configurationId: string) => queryOptions({
    queryKey: solidsControlKeys.calculation(wellId, configurationId),
    queryFn: async () => readResponse(
      await configurations(wellId)({ configurationId }).calculations.get(), solidsControlSummaryResultSchema,
    ),
  }),
  create: async (wellId: string, input: SolidsControlConfigurationCreate) =>
    readResponse(await configurations(wellId).post(input), solidsControlConfigurationSelectSchema),
  revise: async (wellId: string, configurationId: string, input: SolidsControlConfigurationCreate) =>
    readResponse(await configurations(wellId)({ configurationId }).revisions.post(input), solidsControlConfigurationSelectSchema),
};
