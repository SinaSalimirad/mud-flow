import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";

export const solidsControlTypes = ["shaker", "mud-cleaner", "desander", "desilter", "centrifuge", "degasser", "other"] as const;
export const screenDesignationBases = ["unknown", "api", "mesh"] as const;
const label = z.string().trim().min(1).max(255);
export const solidsControlEquipmentSchema = z.strictObject({
  name: label,
  equipment_type: z.enum(solidsControlTypes),
  manufacturer: label.nullable(),
  model: label.nullable(),
  screen_designation: label.nullable(),
  screen_basis: z.enum(screenDesignationBases),
  usage: label.nullable(),
  hours_used: wellboreNumericSchema(4, 2).min(0).max(24).nullable(),
  previous_cumulative_hours: wellboreNumericSchema(12, 2).min(0).nullable(),
}).refine((item) => item.screen_designation !== null || item.screen_basis === "unknown", {
  path: ["screen_basis"], error: "A screen designation is required to specify its basis.",
});
export type SolidsControlEquipment = z.infer<typeof solidsControlEquipmentSchema>;
const configurationShape = {
  name: label,
  description: z.string().trim().max(4000).nullable(),
};
export const solidsControlConfigurationCreateSchema = z.strictObject({
  ...configurationShape,
  equipment: z.array(solidsControlEquipmentSchema).min(1).max(50),
}).refine((input) => new Set(input.equipment.map((pump) => pump.name.toLowerCase())).size === input.equipment.length, {
  path: ["equipment"], error: "Equipment names must be unique within the configuration.",
});
export type SolidsControlConfigurationCreate = z.infer<typeof solidsControlConfigurationCreateSchema>;
export const solidsControlConfigurationSummarySchema = z.strictObject({
  ...configurationShape,
  id: z.uuid(),
  well_id: z.uuid(),
  revision: z.number().int().positive(),
  supersedes_id: z.uuid().nullable(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
});
export const solidsControlConfigurationSelectSchema = solidsControlConfigurationSummarySchema.extend({
  successor_id: z.uuid().nullable(),
  equipment: z.array(solidsControlEquipmentSchema),
});
export type SolidsControlConfiguration = z.infer<typeof solidsControlConfigurationSelectSchema>;
export const solidsControlWellParamsSchema = z.strictObject({ wellId: z.uuid() });
export const solidsControlParamsSchema = solidsControlWellParamsSchema.extend({ configurationId: z.uuid() });
const pageNumber = z.union([z.string().trim().min(1), z.number()]).pipe(z.coerce.number<string | number>().int().min(1));
export const solidsControlListQuerySchema = z.object({
  page: pageNumber.pipe(z.number().max(100_000)).default(1),
  page_size: pageNumber.pipe(z.number().max(100)).default(20),
});
export type SolidsControlListQuery = z.infer<typeof solidsControlListQuerySchema>;
export const solidsControlListResponseSchema = z.strictObject({
  data: z.array(solidsControlConfigurationSummarySchema),
  meta: z.strictObject({ page: z.number().int().positive(), page_size: z.number().int().positive(), has_next: z.boolean() }),
});

export const solidsControlSummaryResultSchema = z.strictObject({
  engine_version: z.literal("1"),
  equipment_count: z.number().int().nonnegative(),
  known_hours_used: z.number().nonnegative(),
  total_equipment_hours_used: z.number().nonnegative().nullable(),
  unresolved_positions: z.array(z.number().int().positive()),
  equipment: z.array(z.strictObject({
    position: z.number().int().positive(),
    cumulative_hours: z.number().nonnegative().nullable(),
  })),
});
export type SolidsControlSummaryResult = z.infer<typeof solidsControlSummaryResultSchema>;
