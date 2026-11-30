import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";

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
export type WellListResponse = z.infer<typeof wellListResponseSchema>;

const wellDateSchema = z.iso
  .date()
  .refine((value) => !value.startsWith("0000-"), {
    error: "Use a year between 0001 and 9999.",
  });
// Historical storage units are not established; no conversion or unit inference is performed.
const waterDepthSchema = wellboreNumericSchema(12, 5).min(0).nullable();
const wellFields = {
  name: z.string().trim().min(1),
  designation: wellDesignationSchema,
  well_type: wellTypeSchema,
  status: wellStatusSchema,
  spud_date: wellDateSchema,
  rig_name: z.string().trim().min(1),
  rig_type: rigTypeSchema,
  water_depth: waterDepthSchema,
};

function waterDepthMatchesRig({
  rig_type,
  water_depth,
}: {
  rig_type?: RigType;
  water_depth?: number | null;
}) {
  return (
    rig_type !== "onshore" || water_depth === null || water_depth === undefined
  );
}
const waterDepthError = {
  path: ["water_depth"],
  error: "Onshore wells must have null water depth.",
};

export const wellCreateSchema = z
  .strictObject(wellFields)
  .omit({ status: true })
  .extend({ project_id: z.uuid(), water_depth: waterDepthSchema.optional() })
  .refine(waterDepthMatchesRig, waterDepthError);
export type WellCreate = z.infer<typeof wellCreateSchema>;

export const wellDataSchema = z
  .strictObject(wellFields)
  .refine(waterDepthMatchesRig, waterDepthError);
export type WellData = z.infer<typeof wellDataSchema>;

export const wellUpdateSchema = z
  .strictObject(wellFields)
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    error: "Provide at least one mutable field.",
  })
  .refine(waterDepthMatchesRig, waterDepthError);
export type WellUpdate = z.infer<typeof wellUpdateSchema>;

export const wellSelectSchema = z
  .strictObject({
    ...wellFields,
    name: z.string(),
    rig_name: z.string(),
    id: z.uuid(),
    project_id: z.uuid(),
    archived_at: z.iso.datetime({ offset: true }).nullable(),
    created_at: z.iso.datetime({ offset: true }),
    updated_at: z.iso.datetime({ offset: true }),
  })
  .refine(waterDepthMatchesRig, waterDepthError);
export type WellSelect = z.infer<typeof wellSelectSchema>;

export const wellParamsSchema = z.strictObject({ wellId: z.uuid() });
export type WellParams = z.infer<typeof wellParamsSchema>;
export const wellArchiveFilterSchema = z
  .enum(["available", "archived", "all"])
  .default("available");
export type WellArchiveFilter = z.infer<typeof wellArchiveFilterSchema>;

const paginationNumberSchema = z
  .union([z.string().trim().min(1), z.number()])
  .pipe(z.coerce.number<string | number>().int().min(1));
export const wellManagementListQuerySchema = z.object({
  page: paginationNumberSchema.pipe(z.number().max(100_000)).default(1),
  page_size: paginationNumberSchema.pipe(z.number().max(100)).default(20),
  project_id: z.uuid().optional(),
  search: z
    .string()
    .trim()
    .max(255)
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
  status: wellStatusSchema.optional(),
  designation: wellDesignationSchema.optional(),
  well_type: wellTypeSchema.optional(),
  rig_type: rigTypeSchema.optional(),
  archive: wellArchiveFilterSchema.optional(),
});
export type WellManagementListQuery = z.infer<
  typeof wellManagementListQuerySchema
>;

export const wellManagementListItemSchema = wellSelectSchema.safeExtend({
  project_name: z.string(),
  project_archived_at: z.iso.datetime({ offset: true }).nullable(),
});
export type WellManagementListItem = z.infer<
  typeof wellManagementListItemSchema
>;
export const wellManagementListResponseSchema = z.strictObject({
  data: z.array(wellManagementListItemSchema),
  meta: z.strictObject({
    page: z.number().int().positive(),
    page_size: z.number().int().positive().max(100),
    has_next: z.boolean(),
  }),
});
export type WellManagementListResponse = z.infer<
  typeof wellManagementListResponseSchema
>;
