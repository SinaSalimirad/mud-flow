import type { MudPropertyCalculation, MudPropertyConfigurationCreate, MudPropertySample } from "validation";

export function calculateSample(sample: MudPropertySample, position: number): MudPropertyCalculation["samples"][number] {
  const issues: MudPropertyCalculation["samples"][number]["issues"] = [];
  const high = sample.rpm_600;
  const low = sample.rpm_300;
  // Dial readings are recorded to thousandths; keep differences exact at that precision.
  const pv = high === null || low === null ? null : (Math.round(high * 1000) - Math.round(low * 1000)) / 1000;
  const yp = high === null || low === null ? null : (2 * Math.round(low * 1000) - Math.round(high * 1000)) / 1000;
  if (pv === null || yp === null) issues.push("incomplete-rheology");
  if (pv !== null && pv < 0) issues.push("negative-pv");
  if (yp !== null && yp < 0) issues.push("negative-yp");

  const oil = sample.oil_pct;
  const water = sample.water_pct;
  const solids = sample.retort_solids_pct;
  const liquid = oil === null || water === null ? null : oil + water;
  const sum = oil === null || water === null || solids === null ? null :
    (Math.round(oil * 1000) + Math.round(water * 1000) + Math.round(solids * 1000)) / 1000;
  // Diagnostic only; glycol or other separately reported phases can explain a non-100 sum.
  if (sum !== null && sum !== 100) issues.push("retort-sum-not-100");
  return {
    position,
    pv_cp: pv,
    yp_lb_100ft2: yp,
    apparent_viscosity_cp: high === null ? null : high / 2,
    oil_ratio_pct: oil !== null && liquid !== null && liquid > 0 ? oil / liquid * 100 : null,
    water_ratio_pct: water !== null && liquid !== null && liquid > 0 ? water / liquid * 100 : null,
    reported_oil_water_solids_sum_pct: sum,
    issues,
  };
}

export function calculateMudProperties(input: MudPropertyConfigurationCreate): MudPropertyCalculation {
  return {
    engine_version: "1",
    samples: input.samples.map((sample, index) => calculateSample(sample, index + 1)),
  };
}
