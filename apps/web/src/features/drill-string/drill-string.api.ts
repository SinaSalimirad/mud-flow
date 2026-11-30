import { queryOptions } from "@tanstack/react-query";
import {
  type DrillStringCreate,
  drillStringAnnularResultSchema,
  drillStringCalculationSchema,
  drillStringListResponseSchema,
  drillStringSelectSchema,
} from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export const drillStringKeys = {
  all: (wellId: string) => ["drill-string", wellId] as const,
  list: (wellId: string, page: number) => ["drill-string", wellId, "list", page] as const,
  detail: (wellId: string, id: string) => ["drill-string", wellId, "detail", id] as const,
  calculations: (wellId: string, id: string) => ["drill-string", wellId, "calculations", id] as const,
  annularScope: (wellId: string) => ["drill-string", wellId, "annular"] as const,
  annular: (wellId: string, id: string) => ["drill-string", wellId, "annular", id] as const,
};

function configurations(wellId: string) {
  return getApi().api.v1.wells({ wellId })["drill-string"].configurations;
}

export const drillStringApi = {
  list: (wellId: string, page: number) => queryOptions({
    queryKey: drillStringKeys.list(wellId, page),
    queryFn: async () => readResponse(
      await configurations(wellId).get({ query: { page, page_size: 20 } }),
      drillStringListResponseSchema,
    ),
  }),
  detail: (wellId: string, configurationId: string) => queryOptions({
    queryKey: drillStringKeys.detail(wellId, configurationId),
    queryFn: async () => readResponse(await configurations(wellId)({ configurationId }).get(), drillStringSelectSchema),
  }),
  calculations: (wellId: string, configurationId: string) => queryOptions({
    queryKey: drillStringKeys.calculations(wellId, configurationId),
    queryFn: async () => readResponse(await configurations(wellId)({ configurationId }).calculations.get(), drillStringCalculationSchema),
  }),
  annular: (wellId: string, configurationId: string) => queryOptions({
    queryKey: drillStringKeys.annular(wellId, configurationId),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    queryFn: async () => readResponse(await configurations(wellId)({ configurationId })["annular-preview"].get(), drillStringAnnularResultSchema),
  }),
  create: async (wellId: string, input: DrillStringCreate) =>
    readResponse(await configurations(wellId).post(input), drillStringSelectSchema),
  revise: async (wellId: string, configurationId: string, input: DrillStringCreate) =>
    readResponse(await configurations(wellId)({ configurationId }).revisions.post(input), drillStringSelectSchema),
};
