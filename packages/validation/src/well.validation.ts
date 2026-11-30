import { z } from "zod";

export const wellDesignations = [
  "exploration",
  "appraisal",
  "development",
  "injection",
  "observation",
] as const;
export const wellTypes = ["vertical", "directional"] as const;
export const wellStatuses = [
  "ongoing",
  "active",
  "pending",
  "finished",
  "suspended",
] as const;
export const rigTypes = ["onshore", "offshore"] as const;

export const wellDesignationSchema = z.enum(wellDesignations);
export type WellDesignation = z.infer<typeof wellDesignationSchema>;
export const wellTypeSchema = z.enum(wellTypes);
export type WellType = z.infer<typeof wellTypeSchema>;
export const wellStatusSchema = z.enum(wellStatuses);
export type WellStatus = z.infer<typeof wellStatusSchema>;
export const rigTypeSchema = z.enum(rigTypes);
export type RigType = z.infer<typeof rigTypeSchema>;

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
