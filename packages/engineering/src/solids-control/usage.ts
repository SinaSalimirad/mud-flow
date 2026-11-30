import type { SolidsControlConfigurationCreate, SolidsControlSummaryResult } from "validation";

// Snapshots may describe the same day, so a revision is not a new reporting period.
export function summarizeSolidsControl(input: SolidsControlConfigurationCreate): SolidsControlSummaryResult {
  let knownHundredths = 0;
  const unresolved: number[] = [];
  const equipment = input.equipment.map((item, index) => {
    const hours = item.hours_used;
    const previous = item.previous_cumulative_hours;
    if (hours === null) unresolved.push(index + 1);
    else knownHundredths += Math.round(hours * 100);
    return {
      position: index + 1,
      cumulative_hours: hours === null || previous === null ? null :
        (Math.round(previous * 100) + Math.round(hours * 100)) / 100,
    };
  });
  return {
    engine_version: "1",
    equipment_count: equipment.length,
    known_hours_used: knownHundredths / 100,
    total_equipment_hours_used: unresolved.length ? null : knownHundredths / 100,
    unresolved_positions: unresolved,
    equipment,
  };
}
