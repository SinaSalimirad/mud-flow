import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";

export const pumpTypes = ["triplex", "duplex"] as const;
export const pumpOperatingStates = ["running", "stopped", "unknown"] as const;
const diameter = wellboreNumericSchema(8, 4).positive();
const label = z.string().trim().min(1).max(255);

export const pumpDataSchema = z.strictObject({
  name: label,
  model: label,
  pump_type: z.enum(pumpTypes),
  stroke_length_inch: diameter,
  liner_diameter_inch: diameter,
  rod_diameter_inch: diameter.nullable(),
  efficiency_pct: wellboreNumericSchema(5, 2).min(0).max(100),
  operating_state: z.enum(pumpOperatingStates),
  strokes_per_minute: wellboreNumericSchema(8, 2).min(0).nullable(),
  measured_output_gal_per_stroke: wellboreNumericSchema(10, 6).positive().nullable(),
}).superRefine((pump, ctx) => {
  if (pump.rod_diameter_inch !== null &&
    (pump.pump_type !== "duplex" || pump.rod_diameter_inch >= pump.liner_diameter_inch))
    ctx.addIssue({ code: "custom", path: ["rod_diameter_inch"], message: "Rod diameter must be smaller than liner diameter and belongs to a duplex pump." });
  if (pump.operating_state === "running" && (pump.strokes_per_minute === null || pump.strokes_per_minute <= 0))
    ctx.addIssue({ code: "custom", path: ["strokes_per_minute"], message: "Running pumps require positive SPM." });
  if (pump.operating_state === "stopped" && pump.strokes_per_minute !== 0)
    ctx.addIssue({ code: "custom", path: ["strokes_per_minute"], message: "Stopped pumps require explicit zero SPM." });
  if (pump.operating_state === "unknown" && pump.strokes_per_minute !== null)
    ctx.addIssue({ code: "custom", path: ["strokes_per_minute"], message: "Unknown operating state requires null SPM." });
});
export type PumpData = z.infer<typeof pumpDataSchema>;
const configurationShape = {
  name: label,
  description: z.string().trim().max(4000).nullable(),
  standpipe_pressure_psi: wellboreNumericSchema(10, 2).min(0).nullable(),
};
export const pumpConfigurationCreateSchema = z.strictObject({
  ...configurationShape,
  pumps: z.array(pumpDataSchema).min(1).max(50),
}).refine((input) => new Set(input.pumps.map((pump) => pump.name.toLowerCase())).size === input.pumps.length, {
  path: ["pumps"], error: "Pump names must be unique within the configuration.",
});
export type PumpConfigurationCreate = z.infer<typeof pumpConfigurationCreateSchema>;
export const pumpConfigurationSummarySchema = z.strictObject({
  ...configurationShape,
  id: z.uuid(),
  well_id: z.uuid(),
  revision: z.number().int().positive(),
  supersedes_id: z.uuid().nullable(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
});
export const pumpConfigurationSelectSchema = pumpConfigurationSummarySchema.extend({
  successor_id: z.uuid().nullable(),
  pumps: z.array(pumpDataSchema),
});
export type PumpConfiguration = z.infer<typeof pumpConfigurationSelectSchema>;
export const pumpWellParamsSchema = z.strictObject({ wellId: z.uuid() });
export const pumpParamsSchema = pumpWellParamsSchema.extend({ configurationId: z.uuid() });
const pageNumber = z.union([z.string().trim().min(1), z.number()]).pipe(z.coerce.number<string | number>().int().min(1));
export const pumpListQuerySchema = z.object({
  page: pageNumber.pipe(z.number().max(100_000)).default(1),
  page_size: pageNumber.pipe(z.number().max(100)).default(20),
});
export type PumpListQuery = z.infer<typeof pumpListQuerySchema>;
export const pumpListResponseSchema = z.strictObject({
  data: z.array(pumpConfigurationSummarySchema),
  meta: z.strictObject({ page: z.number().int().positive(), page_size: z.number().int().positive(), has_next: z.boolean() }),
});
const volume = z.number().nonnegative().nullable();
export const pumpCalculationSchema = z.strictObject({
  engine_version: z.literal("1"),
  pumps: z.array(z.strictObject({
    position: z.number().int().positive(),
    theoretical_gal_per_stroke: volume,
    estimated_gal_per_stroke: volume,
    effective_gal_per_stroke: volume,
    output_source: z.enum(["measured", "estimated", "unknown"]),
    flow_gpm: volume,
    flow_lpm: volume,
    flow_bbl_min: volume,
  })),
  total_gpm: volume,
  total_lpm: volume,
  total_bbl_min: volume,
  modeled_gpm: z.number().nonnegative(),
  unresolved_positions: z.array(z.number().int().positive()),
});
export type PumpCalculation = z.infer<typeof pumpCalculationSchema>;
