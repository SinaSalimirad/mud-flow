import { z } from "zod";

export const wellSummarySchema = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  project_name: z.string(),
});
export type WellSummary = z.infer<typeof wellSummarySchema>;

export const wellListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
  project_id: z.uuid().optional(),
});
export type WellListQuery = z.infer<typeof wellListQuerySchema>;

export const wellListResponseSchema = z.strictObject({
  data: z.array(wellSummarySchema),
  meta: z.strictObject({
    page: z.number().int().positive(),
    page_size: z.number().int().positive(),
    has_next: z.boolean(),
  }),
});
