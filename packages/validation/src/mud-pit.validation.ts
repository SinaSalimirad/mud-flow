import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";

export const mudPitRoles = ["active", "reserve", "not-mud", "unknown"] as const;
const label = z.string().trim().min(1).max(255);
const volume = wellboreNumericSchema(12, 3);
export const mudPitItemSchema = z.strictObject({
  name: label,
  capacity_bbl: volume.positive(),
  pit_role: z.enum(mudPitRoles),
  volume_bbl: volume.min(0).nullable(),
  density_pcf: wellboreNumericSchema(8, 3).positive().nullable(),
  mud_type: label.nullable(),
}).refine((item) => item.volume_bbl === null || item.volume_bbl <= item.capacity_bbl, {
  path: ["volume_bbl"], error: "Recorded volume cannot exceed nominal capacity.",
});
export type MudPitItem = z.infer<typeof mudPitItemSchema>;
const configurationShape = {
  name: label,
  description: z.string().trim().max(4000).nullable(),
};
export const mudPitConfigurationCreateSchema = z.strictObject({
  ...configurationShape,
  pits: z.array(mudPitItemSchema).min(1).max(50),
}).refine((input) => new Set(input.pits.map((item) => item.name.toLowerCase())).size === input.pits.length, {
  path: ["pits"], error: "Pit names must be unique within the configuration.",
});
export type MudPitConfigurationCreate = z.infer<typeof mudPitConfigurationCreateSchema>;
export const mudPitConfigurationSummarySchema = z.strictObject({
  ...configurationShape,
  id: z.uuid(),
  well_id: z.uuid(),
  revision: z.number().int().positive(),
  supersedes_id: z.uuid().nullable(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
});
export const mudPitConfigurationSelectSchema = mudPitConfigurationSummarySchema.extend({
  successor_id: z.uuid().nullable(),
  pits: z.array(mudPitItemSchema),
});
export type MudPitConfiguration = z.infer<typeof mudPitConfigurationSelectSchema>;
export const mudPitWellParamsSchema = z.strictObject({ wellId: z.uuid() });
export const mudPitParamsSchema = mudPitWellParamsSchema.extend({ configurationId: z.uuid() });
const pageNumber = z.union([z.string().trim().min(1), z.number()]).pipe(z.coerce.number<string | number>().int().min(1));
export const mudPitListQuerySchema = z.object({
  page: pageNumber.pipe(z.number().max(100_000)).default(1),
  page_size: pageNumber.pipe(z.number().max(100)).default(20),
});
export type MudPitListQuery = z.infer<typeof mudPitListQuerySchema>;
export const mudPitListResponseSchema = z.strictObject({
  data: z.array(mudPitConfigurationSummarySchema),
  meta: z.strictObject({ page: z.number().int().positive(), page_size: z.number().int().positive(), has_next: z.boolean() }),
});


const amount = z.number().nonnegative();
export const mudPitCalculationSchema = z.strictObject({
  engine_version: z.literal("1"),
  total_capacity_bbl: amount,
  surface_volume_bbl: amount.nullable(),
  known_surface_volume_bbl: amount,
  active_volume_bbl: amount.nullable(),
  reserve_volume_bbl: amount.nullable(),
  not_mud_volume_bbl: amount.nullable(),
  unknown_role_volume_bbl: amount.nullable(),
  free_capacity_bbl: amount.nullable(),
  total_mass_mt: amount.nullable(),
  unresolved_volume_positions: z.array(z.number().int().positive()),
  pits: z.array(z.strictObject({
    position: z.number().int().positive(),
    fill_pct: amount.max(100).nullable(),
    free_capacity_bbl: amount.nullable(),
    mass_mt: amount.nullable(),
  })),
});
export type MudPitCalculation = z.infer<typeof mudPitCalculationSchema>;
