import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";

export const mudFluidTypes = ["wbm", "obm", "brine", "other"] as const;
const label = z.string().trim().min(1).max(255);
export const mudPropertySampleSchema = z.strictObject({
  name: label,
  sample_date: z.iso.date().refine((value) => !value.startsWith("0000"), "Use a calendar year of at least 1."),
  sample_time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/).nullable(),
  sample_from: label.nullable(),
  fluid_type: z.enum(mudFluidTypes),
  fluid_name: label.nullable(),
  flowline_temp_note: label.nullable(),
  depth_md_m: wellboreNumericSchema(8, 2).min(0).nullable(),
  tvd_m: wellboreNumericSchema(8, 2).min(0).nullable(),
  flowline_temp_f: wellboreNumericSchema(8, 3).min(-459.67).nullable(),
  mud_weight_pcf: wellboreNumericSchema(8, 3).positive().nullable(),
  mud_weight_temp_f: wellboreNumericSchema(8, 3).min(-459.67).nullable(),
  funnel_sec_per_qt: wellboreNumericSchema(8, 3).positive().nullable(),
  rheology_temp_f: wellboreNumericSchema(8, 3).min(-459.67).nullable(),
  rpm_600: wellboreNumericSchema(8, 3).min(0).nullable(),
  rpm_300: wellboreNumericSchema(8, 3).min(0).nullable(),
  rpm_200: wellboreNumericSchema(8, 3).min(0).nullable(),
  rpm_100: wellboreNumericSchema(8, 3).min(0).nullable(),
  rpm_6: wellboreNumericSchema(8, 3).min(0).nullable(),
  rpm_3: wellboreNumericSchema(8, 3).min(0).nullable(),
  gel_10s: wellboreNumericSchema(10, 3).min(0).nullable(),
  gel_10m: wellboreNumericSchema(10, 3).min(0).nullable(),
  gel_30m: wellboreNumericSchema(10, 3).min(0).nullable(),
  api_fluid_loss_ml: wellboreNumericSchema(10, 3).min(0).nullable(),
  hthp_fluid_loss_ml: wellboreNumericSchema(10, 3).min(0).nullable(),
  hthp_pressure_psi: wellboreNumericSchema(10, 3).min(0).nullable(),
  api_cake_32nd_in: wellboreNumericSchema(10, 3).min(0).nullable(),
  hthp_cake_32nd_in: wellboreNumericSchema(10, 3).min(0).nullable(),
  hthp_temp_f: wellboreNumericSchema(8, 3).min(-459.67).nullable(),
  oil_pct: wellboreNumericSchema(6, 3).min(0).max(100).nullable(),
  water_pct: wellboreNumericSchema(6, 3).min(0).max(100).nullable(),
  retort_solids_pct: wellboreNumericSchema(6, 3).min(0).max(100).nullable(),
  sand_pct: wellboreNumericSchema(6, 3).min(0).max(100).nullable(),
  glycol_pct: wellboreNumericSchema(6, 3).min(0).max(100).nullable(),
  nacl_wt_pct: wellboreNumericSchema(6, 3).min(0).max(100).nullable(),
  kcl_wt_pct: wellboreNumericSchema(6, 3).min(0).max(100).nullable(),
  cacl2_wt_pct: wellboreNumericSchema(6, 3).min(0).max(100).nullable(),
  ph: wellboreNumericSchema(5, 3).min(0).max(14).nullable(),
  ph_temp_f: wellboreNumericSchema(8, 3).min(-459.67).nullable(),
  mbt_lb_bbl: wellboreNumericSchema(12, 3).min(0).nullable(),
  pm_ml: wellboreNumericSchema(12, 3).min(0).nullable(),
  pf_ml: wellboreNumericSchema(12, 3).min(0).nullable(),
  mf_ml: wellboreNumericSchema(12, 3).min(0).nullable(),
  chloride_mg_l: wellboreNumericSchema(12, 3).min(0).nullable(),
  hardness_mg_l: wellboreNumericSchema(12, 3).min(0).nullable(),
  calcium_mg_l: wellboreNumericSchema(12, 3).min(0).nullable(),
  nacl_lb_bbl: wellboreNumericSchema(12, 3).min(0).nullable(),
  kcl_lb_bbl: wellboreNumericSchema(12, 3).min(0).nullable(),
  cacl2_lb_bbl: wellboreNumericSchema(12, 3).min(0).nullable(),
  electrical_stability_v: wellboreNumericSchema(12, 3).min(0).nullable(),
  lime_lb_bbl: wellboreNumericSchema(12, 3).min(0).nullable(),
  remarks: z.string().trim().max(4000).nullable(),
}).refine((sample) => sample.tvd_m === null || sample.depth_md_m === null || sample.tvd_m <= sample.depth_md_m, {
  path: ["tvd_m"], error: "TVD cannot exceed measured depth for the same datum.",
});
export type MudPropertySample = z.infer<typeof mudPropertySampleSchema>;
const configurationShape = {
  name: label,
  description: z.string().trim().max(4000).nullable(),
};
export const mudPropertyConfigurationCreateSchema = z.strictObject({
  ...configurationShape,
  samples: z.array(mudPropertySampleSchema).min(1).max(50),
}).refine((input) => new Set(input.samples.map((item) => item.name.toLowerCase())).size === input.samples.length, {
  path: ["samples"], error: "Sample labels must be unique within the configuration.",
});
export type MudPropertyConfigurationCreate = z.infer<typeof mudPropertyConfigurationCreateSchema>;
export const mudPropertyConfigurationSummarySchema = z.strictObject({
  ...configurationShape,
  id: z.uuid(),
  well_id: z.uuid(),
  revision: z.number().int().positive(),
  supersedes_id: z.uuid().nullable(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
});
export const mudPropertyConfigurationSelectSchema = mudPropertyConfigurationSummarySchema.extend({
  successor_id: z.uuid().nullable(),
  samples: z.array(mudPropertySampleSchema),
});
export type MudPropertyConfiguration = z.infer<typeof mudPropertyConfigurationSelectSchema>;
export const mudPropertyWellParamsSchema = z.strictObject({ wellId: z.uuid() });
export const mudPropertyParamsSchema = mudPropertyWellParamsSchema.extend({ configurationId: z.uuid() });
const pageNumber = z.union([z.string().trim().min(1), z.number()]).pipe(z.coerce.number<string | number>().int().min(1));
export const mudPropertyListQuerySchema = z.object({
  page: pageNumber.pipe(z.number().max(100_000)).default(1),
  page_size: pageNumber.pipe(z.number().max(100)).default(20),
});
export type MudPropertyListQuery = z.infer<typeof mudPropertyListQuerySchema>;
export const mudPropertyListResponseSchema = z.strictObject({
  data: z.array(mudPropertyConfigurationSummarySchema),
  meta: z.strictObject({ page: z.number().int().positive(), page_size: z.number().int().positive(), has_next: z.boolean() }),
});



export const mudPropertyCalculationSchema = z.strictObject({
  engine_version: z.literal("1"),
  samples: z.array(z.strictObject({
    position: z.number().int().positive(),
    pv_cp: z.number().nullable(),
    yp_lb_100ft2: z.number().nullable(),
    apparent_viscosity_cp: z.number().nonnegative().nullable(),
    oil_ratio_pct: z.number().min(0).max(100).nullable(),
    water_ratio_pct: z.number().min(0).max(100).nullable(),
    reported_oil_water_solids_sum_pct: z.number().nonnegative().nullable(),
    issues: z.array(z.enum(["negative-pv", "negative-yp", "retort-sum-not-100", "incomplete-rheology"])),
  })),
});
export type MudPropertyCalculation = z.infer<typeof mudPropertyCalculationSchema>;
