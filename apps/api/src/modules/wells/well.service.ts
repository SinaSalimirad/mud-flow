import type { WellListQuery } from "validation";
import * as query from "./well.query";

export async function findPage(input: WellListQuery) {
  const rows = await query.findPage(input);
  return {
    data: rows.slice(0, input.page_size),
    meta: {
      page: input.page,
      page_size: input.page_size,
      has_next: rows.length > input.page_size,
    },
  };
}
