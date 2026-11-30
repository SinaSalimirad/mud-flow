import { calculateAnnularVolume, calculateDrillString, calculateHydraulics, calculateMudPits, calculateMudProperties, calculatePumpConfiguration, calculateReportVolume, summarizeSolidsControl } from "engineering";
import { type DailyReportPayload, dailyReportSnapshotSchema } from "validation";
import type { Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { captureInventory } from "./report-inventory";
import { captureSources } from "./report-sources";

type Sources = Awaited<ReturnType<typeof captureSources>>;

function calculations(input: DailyReportPayload, sources: Sources) {
  const { drill_string, pumps, mud, pits, solids, geometry } = sources;
  const drill = drill_string ? calculateDrillString(drill_string) : null;
  let hydraulics = null;
  if (input.hydraulic_sample_position !== null && drill_string && pumps && mud) {
    const sample = mud.samples[input.hydraulic_sample_position - 1];
    if (!sample) throw new DomainError("INVALID_DAILY_REPORT", "Hydraulic sample position is not in the selected sample set.");
    // The preview uses exactly the geometry stored in this report, not a second live query.
    hydraulics = calculateHydraulics({
      selection: { drill_string_id: drill_string.id, pump_configuration_id: pumps.id, mud_property_configuration_id: mud.id,
        sample_position: input.hydraulic_sample_position,
        tvd_m: input.bit_depth_m === drill?.total_length_m && input.tvd_m !== null && input.tvd_m > 0 ? input.tvd_m : null, surface_loss_psi: input.surface_loss_psi, bit_model: input.bit_model },
      drill_string, pumps, sample, geometry,
    });
  }
  return {
    drill_string_results: drill,
    annular_results: drill && drill_string ? calculateAnnularVolume(drill_string, drill, geometry) : null,
    pump_results: pumps ? calculatePumpConfiguration(pumps) : null,
    mud_results: mud ? calculateMudProperties(mud) : null,
    pit_results: pits ? calculateMudPits(pits) : null,
    solids_results: solids ? summarizeSolidsControl(solids) : null,
    hydraulics,
  };
}

function warningsFor(date: string, sources: Sources, result: ReturnType<typeof calculations>, volumeStatus: string, hours: number | null, inventory: Awaited<ReturnType<typeof captureInventory>>) {
  const warnings: string[] = [];
  if (!sources.section) warnings.push("No planned section selected.");
  if (!sources.geometry.length) warnings.push("Actual geometry is missing.");
  if (!sources.survey.length) warnings.push("Survey is missing.");
  for (const [label, value] of [["Drill string", sources.drill_string], ["Pumps", sources.pumps], ["Mud samples", sources.mud], ["Mud pits", sources.pits], ["Solids control", sources.solids]] as const)
    if (!value) warnings.push(`${label} configuration not selected.`);
  if (sources.mud?.samples.some((sample) => sample.sample_date !== date)) warnings.push("Selected sample dates differ from the report date; verify applicability.");
  if (result.hydraulics) warnings.push(...result.hydraulics.issues.map((issue) => `Hydraulics: ${issue}`));
  else warnings.push("Hydraulic preview not selected.");
  if (volumeStatus !== "balanced") warnings.push(`Mud volume balance: ${volumeStatus}.`);
  if (hours !== 24) warnings.push("Operation hours do not establish a complete 24-hour day.");
  if (inventory.daily.summary.unpriced_used_rows) warnings.push("Daily consumption cost is incomplete.");
  if (inventory.daily.summary.unassigned_used_rows) warnings.push("Some daily material usage has no section assignment.");
  if (!inventory.movements.length) warnings.push("No inventory movements recorded for this date; activity is not confirmed zero.");
  if (result.pit_results?.surface_volume_bbl === null) warnings.push("Surface pit readings are incomplete.");
  return warnings;
}

export async function captureSnapshot(wellId: string, date: string, input: DailyReportPayload, tx: Transaction) {
  const sources = await captureSources(wellId, input, tx);
  const result = calculations(input, sources);
  const inventory = await captureInventory(wellId, date, input.section_id, tx);
  const volume = calculateReportVolume(input.volume);
  const known = input.operations.reduce((total, row) => total + Math.round((row.hours ?? 0) * 100), 0) / 100;
  const hours = !input.operations.length || input.operations.some((row) => row.hours === null) ? null : known;
  const warnings = warningsFor(date, sources, result, volume.status, hours, inventory);
  if (input.tvd_m !== null && result.drill_string_results && input.bit_depth_m !== result.drill_string_results.total_length_m)
    warnings.push("Report bit MD differs from assembled length; review hydraulic TVD datum.");
  return dailyReportSnapshotSchema.parse({
    schema_version: 1, captured_at: new Date().toISOString(), ...sources, ...result, ...inventory,
    volume_result: volume, operation_hours: hours, known_operation_hours: known, warnings,
  });
}
