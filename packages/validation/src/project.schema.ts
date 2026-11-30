import { z } from "zod";

export const projectStatuses = [
  "ongoing",
  "active",
  "pending",
  "finished",
  "suspended",
] as const;
export const projectStatusSchema = z.enum(projectStatuses);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

// This checks code format, not membership in the ISO 4217 registry.
export const projectCurrencySchema = z
  .string()
  .length(3)
  .regex(/^[A-Z]{3}$/);
export type ProjectCurrency = z.infer<typeof projectCurrencySchema>;

const projectDateSchema = z.iso
  .date()
  .refine((value) => !value.startsWith("0000-"), {
    error: "Use a year between 0001 and 9999.",
  });

const projectFields = {
  name: z.string().trim().min(1).max(255),
  description: z.string().nullable(),
  field: z.string().trim().min(1),
  startDate: projectDateSchema.nullable(),
  endDate: projectDateSchema.nullable(),
  currency: projectCurrencySchema.nullable(),
};

function datesInOrder({
  startDate,
  endDate,
}: {
  startDate?: string | null;
  endDate?: string | null;
}) {
  return !startDate || !endDate || endDate >= startDate;
}

const dateError = {
  path: ["endDate"],
  error: "End date must be on or after the start date.",
};

export const projectCreateSchema = z
  .strictObject({
    ...projectFields,
    organizationId: z.uuid(),
    description: projectFields.description.optional(),
    startDate: projectFields.startDate.optional(),
    endDate: projectFields.endDate.optional(),
    currency: projectFields.currency.optional(),
  })
  .refine(datesInOrder, dateError);
export type ProjectCreate = z.infer<typeof projectCreateSchema>;

export const projectDataSchema = z
  .strictObject({ ...projectFields, status: projectStatusSchema })
  .refine(datesInOrder, dateError);
export type ProjectData = z.infer<typeof projectDataSchema>;

// A one-date PATCH must be merged with persisted state and checked with DataSchema by the service.
export const projectUpdateSchema = z
  .strictObject({ ...projectFields, status: projectStatusSchema })
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    error: "Provide at least one mutable field.",
  })
  .refine(datesInOrder, dateError);
export type ProjectUpdate = z.infer<typeof projectUpdateSchema>;

export const projectSelectSchema = z.strictObject({
  ...projectFields,
  // Preserve stored text, including surrounding whitespace accepted by the database.
  name: z.string(),
  field: z.string(),
  status: projectStatusSchema,
  organizationId: z.uuid(),
  id: z.uuid(),
  archived_at: z.iso.datetime({ offset: true }).nullable(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
});
export type ProjectSelect = z.infer<typeof projectSelectSchema>;
export type Project = z.infer<typeof projectSelectSchema>;

export const projectParamsSchema = z.strictObject({ projectId: z.uuid() });
export type ProjectParams = z.infer<typeof projectParamsSchema>;

export const projectArchiveFilterSchema = z
  .enum(["available", "archived", "all"])
  .default("available");
export type ProjectArchiveFilter = z.infer<typeof projectArchiveFilterSchema>;

// Guard coercion so booleans, nulls, and blank strings cannot become page numbers.
const paginationNumberSchema = z
  .union([z.string().trim().min(1), z.number()])
  .pipe(z.coerce.number<string | number>().int().min(1));

export const projectListQuerySchema = z.object({
  page: paginationNumberSchema.pipe(z.number().max(100_000)).default(1),
  page_size: paginationNumberSchema.pipe(z.number().max(100)).default(20),
  // Empty search terms are omitted, so they never restrict the collection.
  search: z
    .string()
    .trim()
    .max(255)
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
  status: projectStatusSchema.optional(),
  // A collection filter only; this does not establish ownership or tenant isolation.
  organization_id: z.uuid().optional(),
  archive: projectArchiveFilterSchema.optional(),
});
export type ProjectListQuery = z.infer<typeof projectListQuerySchema>;

export const projectListResponseSchema = z.strictObject({
  data: z.array(projectSelectSchema),
  meta: z.strictObject({
    page: z.number().int().positive(),
    page_size: z.number().int().positive().max(100),
    has_next: z.boolean(),
  }),
});
export type ProjectListResponse = z.infer<typeof projectListResponseSchema>;
