import { queryOptions } from "@tanstack/react-query";
import { wellListResponseSchema } from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export function wellsQuery(page: number, projectId?: string) {
  return queryOptions({
    queryKey: projectId ? ["wells", "project", projectId, page] : ["wells", page],
    queryFn: async () =>
      readResponse(
        await getApi().api.v1.wells.get({ query: { page, page_size: 20, ...(projectId ? { project_id: projectId } : {}) } }),
        wellListResponseSchema,
      ),
  });
}
