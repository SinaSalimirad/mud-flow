import { queryOptions } from "@tanstack/react-query";
import { wellListResponseSchema } from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export function wellsQuery(page: number) {
  return queryOptions({
    queryKey: ["wells", page],
    queryFn: async () =>
      readResponse(
        await getApi().api.v1.wells.get({ query: { page, page_size: 20 } }),
        wellListResponseSchema,
      ),
  });
}
