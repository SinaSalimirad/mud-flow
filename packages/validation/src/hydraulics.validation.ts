import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";

export const hydraulicsParamsSchema = z.strictObject({ wellId: z.uuid() });
export const hydraulicsPreviewSchema = z.strictObject({
  drill_string_id: z.uuid(),
  pump_configuration_id: z.uuid(),
  mud_property_configuration_id: z.uuid(),
  sample_position: z.number().int().min(1).max(50),
  tvd_m: wellboreNumericSchema(10, 2).positive().nullable(),
  surface_loss_psi: wellboreNumericSchema(12, 2).min(0).nullable(),
  bit_model: z.enum(["pdc", "conventional", "unknown"]),
});
export type HydraulicsPreview = z.infer<typeof hydraulicsPreviewSchema>;

const amount = z.number().nonnegative().nullable();
const fit = z.strictObject({ n: z.number().positive().max(1), k_field: z.number().positive() }).nullable();
const segment = z.strictObject({
  position: z.number().int().positive(),
  name: z.string(),
  top_md_m: z.number().nonnegative(),
  bottom_md_m: z.number().nonnegative(),
  inner_diameter_inch: amount,
  outer_diameter_inch: amount,
  velocity_ft_min: amount,
  reynolds: amount,
  regime: z.enum(["static", "laminar", "transition", "turbulent", "unknown"]),
  loss_psi: amount,
  issue: z.enum(["missing-geometry", "ambiguous-geometry", "unmodeled-tool", "no-clearance", "no-flow-path", "missing-flow", "missing-density", "invalid-rheology", "transition-unsupported", "numeric-limit"]).nullable(),
});
export type HydraulicSegment = z.infer<typeof segment>;
export const hydraulicsCalculationSchema = z.strictObject({
  engine_version: z.literal("1"),
  basis: z.literal("source-power-law-preview"),
  flow_gpm: amount,
  mud_weight_pcf: amount,
  string_length_m: z.number().nonnegative(),
  tvd_m: amount,
  pv_cp: z.number().nullable(),
  yp_lb_100ft2: z.number().nullable(),
  pipe_fit: fit,
  annular_fit: fit,
  tfa_in2: amount,
  pipe_loss_psi: amount,
  annular_loss_psi: amount,
  bit_loss_psi: amount,
  tool_loss_psi: amount,
  surface_loss_psi: amount,
  modeled_total_psi: amount,
  recorded_spp_psi: amount,
  spp_difference_psi: z.number().nullable(),
  ecd_pcf: amount,
  jet_velocity_ft_sec: amount,
  bit_hhp: amount,
  bit_hsi: amount,
  bit_pressure_share_pct: amount,
  issues: z.array(z.string()),
  pipe_segments: z.array(segment),
  annular_segments: z.array(segment),
});
export type HydraulicsCalculation = z.infer<typeof hydraulicsCalculationSchema>;
export const hydraulicsResultSchema = hydraulicsCalculationSchema.safeExtend({
  selection: hydraulicsPreviewSchema,
  well_id: z.uuid(),
  calculated_at: z.iso.datetime({ offset: true }),
  source: z.strictObject({
    drill_string_name: z.string(), drill_string_revision: z.number().int().positive(),
    pump_name: z.string(), pump_revision: z.number().int().positive(),
    mud_name: z.string(), mud_revision: z.number().int().positive(),
    sample_name: z.string(), sample_date: z.string(), sample_time: z.string().nullable(),
    geometry_interval_count: z.number().int().nonnegative(),
  }),
});
export type HydraulicsResult = z.infer<typeof hydraulicsResultSchema>;
