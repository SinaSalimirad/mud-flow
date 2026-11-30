import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";
import { drillStringSelectSchema } from "./drill-string.validation";
import { drillStringCalculationSchema, drillStringAnnularResultSchema } from "./drill-string-calculations.validation";
import { pumpConfigurationSelectSchema, pumpCalculationSchema } from "./pump.validation";
import { mudPropertyConfigurationSelectSchema, mudPropertyCalculationSchema } from "./mud-property.validation";
import { mudPitConfigurationSelectSchema, mudPitCalculationSchema } from "./mud-pit.validation";
import { solidsControlConfigurationSelectSchema, solidsControlSummaryResultSchema } from "./solids-control.validation";
import { inventoryMovementSchema, inventoryAnalyticsResponseSchema, inventoryPageSchema } from "./inventory.validation";
import { wellboreGeometryIntervalSelectSchema } from "./wellbore-geometry-interval.validation";
import { wellboreGeometryProgramSectionSelectSchema } from "./wellbore-geometry-program-section.validation";
import { wellboreSurveyStationSelectSchema } from "./wellbore-survey-station.validation";
import { hydraulicsCalculationSchema } from "./hydraulics.validation";

const date = z.iso.date().refine((value) => !value.startsWith("0000"));
const timestamp = z.iso.datetime({ offset: true });
const volume = wellboreNumericSchema(12, 3).min(0).nullable();
const depth = wellboreNumericSchema(10, 2).min(0).nullable();
const note = z.string().trim().max(8000);
const reference = z.uuid().nullable();
export const reportVolumeFields = [
  "start_bbl", "chemical_bbl", "water_bbl", "diesel_bbl", "received_bbl", "returned_bbl",
  "dumped_bbl", "shakers_bbl", "evaporation_bbl", "centrifuge_bbl", "trip_loss_bbl",
  "desander_desilter_bbl", "pit_cleaning_bbl", "other_bbl", "formation_bbl", "left_in_hole_bbl",
  "end_surface_mud_bbl", "end_downhole_mud_bbl",
] as const;
export const reportVolumeSchema = z.strictObject({
  start_bbl: volume,
  chemical_bbl: volume,
  water_bbl: volume,
  diesel_bbl: volume,
  received_bbl: volume,
  returned_bbl: volume,
  dumped_bbl: volume,
  shakers_bbl: volume,
  evaporation_bbl: volume,
  centrifuge_bbl: volume,
  trip_loss_bbl: volume,
  desander_desilter_bbl: volume,
  pit_cleaning_bbl: volume,
  other_bbl: volume,
  formation_bbl: volume,
  left_in_hole_bbl: volume,
  end_surface_mud_bbl: volume,
  end_downhole_mud_bbl: volume,
});
export type ReportVolume = z.infer<typeof reportVolumeSchema>;
export const reportOperationSchema = z.strictObject({
  activity: z.string().trim().min(1).max(255),
  hours: wellboreNumericSchema(4, 2).min(0).max(24).nullable(),
  note,
});
export const dailyReportPayloadSchema = z.strictObject({
  operator: z.string().trim().max(255),
  contractor: z.string().trim().max(255),
  engineer: z.string().trim().max(255),
  current_activity: z.string().trim().max(255),
  bit_depth_m: depth, hole_td_m: depth, tvd_m: depth, drilled_m: depth,
  section_id: reference,
  drill_string_id: reference, pump_configuration_id: reference,
  mud_property_configuration_id: reference, mud_pit_configuration_id: reference, solids_control_configuration_id: reference,
  hydraulic_sample_position: z.number().int().min(1).max(50).nullable(),
  surface_loss_psi: wellboreNumericSchema(12, 2).min(0).nullable(),
  bit_model: z.enum(["pdc", "conventional", "unknown"]),
  operations: z.array(reportOperationSchema).max(100),
  drilling_remarks: note, fluid_remarks: note, next_plan: note,
  volume: reportVolumeSchema,
}).superRefine((value, ctx) => {
  if (value.bit_depth_m !== null && value.hole_td_m !== null && value.bit_depth_m > value.hole_td_m)
    ctx.addIssue({ code: "custom", path: ["bit_depth_m"], message: "Bit MD cannot exceed hole TD." });
  if (value.tvd_m !== null && value.bit_depth_m !== null && value.tvd_m > value.bit_depth_m)
    ctx.addIssue({ code: "custom", path: ["tvd_m"], message: "TVD cannot exceed bit MD for the same datum." });
  if (value.operations.reduce((sum, row) => sum + Math.round((row.hours ?? 0) * 100), 0) > 2400)
    ctx.addIssue({ code: "custom", path: ["operations"], message: "Non-overlapping activity hours cannot exceed 24." });
  if (value.hydraulic_sample_position !== null && (!value.drill_string_id || !value.pump_configuration_id || !value.mud_property_configuration_id))
    ctx.addIssue({ code: "custom", path: ["hydraulic_sample_position"], message: "Hydraulics requires drill string, pump and mud sample configurations." });
});
export type DailyReportPayload = z.infer<typeof dailyReportPayloadSchema>;
export const reportVolumeResultSchema = z.strictObject({
  engine_version: z.literal("1"),
  built_bbl: z.number().nonnegative().nullable(),
  losses_bbl: z.number().nonnegative().nullable(),
  expected_end_bbl: z.number().nullable(),
  observed_end_bbl: z.number().nonnegative().nullable(),
  difference_bbl: z.number().nullable(),
  status: z.enum(["incomplete", "negative-expected", "balanced", "unbalanced"]),
});
export type ReportVolumeResult = z.infer<typeof reportVolumeResultSchema>;
export const dailyReportSnapshotSchema = z.strictObject({
  schema_version: z.literal(1), captured_at: timestamp,
  header: z.strictObject({ well_name: z.string(), project_name: z.string(), field: z.string(), rig_name: z.string(), designation: z.string(), spud_date: date }),
  section: wellboreGeometryProgramSectionSelectSchema.nullable(),
  geometry: z.array(wellboreGeometryIntervalSelectSchema),
  survey: z.array(wellboreSurveyStationSelectSchema),
  drill_string: drillStringSelectSchema.nullable(),
  drill_string_results: drillStringCalculationSchema.nullable(),
  annular_results: drillStringAnnularResultSchema.nullable(),
  pumps: pumpConfigurationSelectSchema.nullable(),
  pump_results: pumpCalculationSchema.nullable(),
  mud: mudPropertyConfigurationSelectSchema.nullable(),
  mud_results: mudPropertyCalculationSchema.nullable(),
  pits: mudPitConfigurationSelectSchema.nullable(),
  pit_results: mudPitCalculationSchema.nullable(),
  solids: solidsControlConfigurationSelectSchema.nullable(),
  solids_results: solidsControlSummaryResultSchema.nullable(),
  hydraulics: hydraulicsCalculationSchema.nullable(),
  movements: z.array(inventoryMovementSchema),
  closing_stock: z.array(inventoryMovementSchema),
  daily: inventoryAnalyticsResponseSchema,
  monthly: inventoryAnalyticsResponseSchema,
  section_consumption: inventoryAnalyticsResponseSchema.nullable(),
  cumulative: inventoryAnalyticsResponseSchema,
  volume_result: reportVolumeResultSchema,
  operation_hours: z.number().nonnegative().nullable(),
  known_operation_hours: z.number().nonnegative(),
  warnings: z.array(z.string()),
});
export type DailyReportSnapshot = z.infer<typeof dailyReportSnapshotSchema>;
export const dailyReportStatuses = ["draft", "finalized"] as const;
const reportShape = {
  report_date: date,
  report_no: z.number().int().min(1).max(1000000),
};
export const dailyReportCreateSchema = z.strictObject({ ...reportShape, payload: dailyReportPayloadSchema });
export type DailyReportCreate = z.infer<typeof dailyReportCreateSchema>;
export const dailyReportUpdateSchema = z.strictObject({ expected_version: z.number().int().positive(), payload: dailyReportPayloadSchema });
export const dailyReportFinalizeSchema = z.strictObject({ expected_version: z.number().int().positive(), acknowledged: z.literal(true), review_note: z.string().trim().min(1).max(4000) });
export const dailyReportSummarySchema = z.strictObject({
  ...reportShape, id: z.uuid(), well_id: z.uuid(), status: z.enum(dailyReportStatuses), version: z.number().int().positive(),
  created_at: timestamp, updated_at: timestamp, finalized_at: timestamp.nullable(),
});
export const dailyReportSchema = dailyReportSummarySchema.extend({
  payload: dailyReportPayloadSchema, snapshot: dailyReportSnapshotSchema, review_note: z.string().nullable(),
});
export type DailyReport = z.infer<typeof dailyReportSchema>;
export const dailyReportListSchema = z.strictObject({ data: z.array(dailyReportSummarySchema), meta: z.strictObject({ page: z.number().int().positive(), page_size: z.number().int().positive(), has_next: z.boolean() }) });
export const dailyReportPageSchema = inventoryPageSchema.extend({ status: z.enum(dailyReportStatuses).optional() });
export type DailyReportPage = z.infer<typeof dailyReportPageSchema>;
export const dailyReportWellParamsSchema = z.strictObject({ wellId: z.uuid() });
export const dailyReportParamsSchema = dailyReportWellParamsSchema.extend({ reportId: z.uuid() });
