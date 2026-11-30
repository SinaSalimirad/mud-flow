import { queryOptions } from "@tanstack/react-query";
import {
  type WellCreate,
  type WellManagementListQuery,
  type WellUpdate,
  wellListResponseSchema,
  wellManagementListResponseSchema,
  wellSelectSchema,
} from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export const wellKeys = {
  all: ["wells"] as const,
  picker: (page: number, projectId?: string) =>
    projectId ? ["wells", "project", projectId, page] as const : ["wells", page] as const,
  management: (input: WellManagementListQuery) =>
    ["wells", "management", input] as const,
  detail: (id: string) => ["wells", "detail", id] as const,
};

export function wellsQuery(page: number, projectId?: string) {
  return queryOptions({
    queryKey: wellKeys.picker(page, projectId),
    queryFn: async () =>
      readResponse(
        await getApi().api.v1.wells.get({
          query: { page, page_size: 20, ...(projectId ? { project_id: projectId } : {}) },
        }),
        wellListResponseSchema,
      ),
  });
}

export const wellApi = {
  list: (input: WellManagementListQuery) =>
    queryOptions({
      queryKey: wellKeys.management(input),
      queryFn: async () =>
        readResponse(
          await getApi().api.v1.wells.management.get({ query: input }),
          wellManagementListResponseSchema,
        ),
    }),
  detail: (wellId: string) =>
    queryOptions({
      queryKey: wellKeys.detail(wellId),
      queryFn: async () =>
        readResponse(
          await getApi().api.v1.wells({ wellId }).get(),
          wellSelectSchema,
        ),
    }),
  create: async (body: WellCreate) =>
    readResponse(await getApi().api.v1.wells.post(body), wellSelectSchema),
  update: async (wellId: string, body: WellUpdate) =>
    readResponse(await getApi().api.v1.wells({ wellId }).patch(body), wellSelectSchema),
  archive: async (wellId: string) =>
    readResponse(await getApi().api.v1.wells({ wellId }).archive.post(undefined), wellSelectSchema),
  restore: async (wellId: string) =>
    readResponse(await getApi().api.v1.wells({ wellId }).restore.post(undefined), wellSelectSchema),
};
