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

export const projectCurrencySchema = z.string().regex(/^[A-Z]{3}$/);
export type ProjectCurrency = z.infer<typeof projectCurrencySchema>;

const projectDateSchema = z.iso
  .date()
  .refine((value) => !value.startsWith("0000-"), {
    error: "Use a year between 0001 and 9999.",
  });

export const projectCreateSchema = z
  .strictObject({
    organizationId: z.uuid(),
    name: z.string().trim().min(1).max(255),
    description: z.string().nullish(),
    field: z.string().trim().min(1),
    startDate: projectDateSchema.nullish(),
    endDate: projectDateSchema.nullish(),
    currency: projectCurrencySchema.nullish(),
  })
  .refine(
    ({ startDate, endDate }) => !startDate || !endDate || endDate >= startDate,
    {
      path: ["endDate"],
      error: "End date must be on or after the start date.",
    },
  );

export type ProjectCreate = z.infer<typeof projectCreateSchema>;
