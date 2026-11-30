import type { ReportVolume, ReportVolumeResult } from "validation";

function sum(values: (number | null)[]) {
  if (values.some((value) => value === null)) return null;
  return values.reduce<number>((total, value) => total + Math.round((value ?? 0) * 1000), 0);
}

// All inputs are bbl. Keep the accounting at the input precision and never turn blanks into zero.
export function calculateReportVolume(input: ReportVolume): ReportVolumeResult {
  const built = sum([input.chemical_bbl, input.water_bbl, input.diesel_bbl]);
  const losses = sum([input.dumped_bbl, input.shakers_bbl, input.evaporation_bbl, input.centrifuge_bbl,
    input.trip_loss_bbl, input.desander_desilter_bbl, input.pit_cleaning_bbl, input.other_bbl, input.formation_bbl, input.left_in_hole_bbl]);
  const opening = sum([input.start_bbl, input.received_bbl]);
  const returned = sum([input.returned_bbl]);
  const expected = opening === null || built === null || returned === null || losses === null ? null : opening + built - returned - losses;
  const observed = sum([input.end_surface_mud_bbl, input.end_downhole_mud_bbl]);
  const difference = expected === null || observed === null ? null : observed - expected;
  return {
    engine_version: "1",
    built_bbl: built === null ? null : built / 1000,
    losses_bbl: losses === null ? null : losses / 1000,
    expected_end_bbl: expected === null ? null : expected / 1000,
    observed_end_bbl: observed === null ? null : observed / 1000,
    difference_bbl: difference === null ? null : difference / 1000,
    status: expected !== null && expected < 0 ? "negative-expected" : difference === null ? "incomplete" : difference === 0 ? "balanced" : "unbalanced",
  };
}
