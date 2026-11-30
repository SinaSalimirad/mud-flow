import type { DrillStringCreate, HydraulicsCalculation, HydraulicsPreview, MudPropertySample, PumpConfigurationCreate, WellboreGeometryIntervalSelect } from "validation";
import { calculateAnnularVolume } from "../drill-string/annular-volume";
import { calculateDrillString } from "../drill-string/volumes";
import { calculatePumpConfiguration } from "../pumps/output";
import { calculateSample } from "../mud-properties/rheology";
import { fitPowerLaw } from "./power-law";
import { annularSegments, completeLoss, pipeSegments } from "./segments";

type Geometry = Pick<WellboreGeometryIntervalSelect, "section_type" | "top_md_m" | "bottom_md_m" | "outer_diameter_inch" | "bore_diameter_inch">;
function finite(value: number) { return Number.isFinite(value) && value >= 0 ? value : null; }

function bitResults(flow: number | null, density: number | null, tfa: number | null, size: number | null, model: HydraulicsPreview["bit_model"]) {
  const velocity = flow !== null && tfa !== null && tfa > 0 ? finite(flow * 231 / (60 * 12 * tfa)) : null;
  const ppg = density === null ? null : density * 231 / 1728;
  // DMR AH399/AH400, two explicitly selected nozzle correlations.
  const coefficient = model === "pdc" ? 1 / 10858 : 156 / (4 / Math.PI * 32 ** 2) ** 2;
  const loss = model !== "unknown" && flow !== null && ppg !== null && tfa !== null && tfa > 0 ? finite(coefficient * ppg * flow ** 2 / tfa ** 2) : null;
  const hhp = loss !== null && flow !== null ? finite(loss * flow / 1714) : null;
  return { bit_loss_psi: loss, jet_velocity_ft_sec: velocity, bit_hhp: hhp,
    bit_hsi: hhp !== null && size !== null && size > 0 ? finite(hhp / (Math.PI * size ** 2 / 4)) : null };
}

export function calculateHydraulics(input: {
  selection: HydraulicsPreview; drill_string: DrillStringCreate; pumps: PumpConfigurationCreate;
  sample: MudPropertySample; geometry: Geometry[];
}): HydraulicsCalculation {
  const { selection, drill_string: string, pumps, sample, geometry } = input;
  const stringResult = calculateDrillString(string);
  const annular = calculateAnnularVolume(string, stringResult, geometry);
  const flow = calculatePumpConfiguration(pumps).total_gpm;
  const density = sample.mud_weight_pcf;
  const fits = fitPowerLaw(sample);
  const rheology = calculateSample(sample, selection.sample_position);
  const pipe = pipeSegments(string, stringResult, { flow_gpm: flow, density_pcf: density, fit: fits.pipe });
  const annulus = annularSegments(string, annular, { flow_gpm: flow, density_pcf: density, fit: fits.annular });
  const pipeLoss = completeLoss(pipe);
  const annularLoss = completeLoss(annulus);
  const tfa = stringResult.tfa.effective_in2;
  const bit = bitResults(flow, density, tfa, string.bit?.bit_size_inch ?? null, selection.bit_model);
  const tool = string.downhole_pressure_loss_psi;
  const surface = selection.surface_loss_psi;
  const losses = [pipeLoss, annularLoss, bit.bit_loss_psi, tool, surface];
  const inconsistentStaticLoss = flow === 0 && ((tool ?? 0) > 0 || (surface ?? 0) > 0);
  const total = inconsistentStaticLoss || losses.some((loss) => loss === null) ? null : finite(losses.reduce<number>((sum, loss) => sum + (loss ?? 0), 0));
  const tvd = selection.tvd_m;
  const validTvd = tvd !== null && tvd > 0 && tvd <= stringResult.total_length_m;
  const ecd = validTvd && tvd !== null && density !== null && annularLoss !== null ? finite(density + annularLoss * 144 / (tvd / 0.3048)) : null;
  const issues: string[] = [];
  if (flow === null) issues.push("Incomplete pump output.");
  if (density === null) issues.push("Mud weight is missing.");
  if (!fits.pipe || !fits.annular) issues.push("Power-law fit requires positive increasing readings and 0 < n <= 1 for both ranges.");
  if (pipeLoss === null || annularLoss === null) issues.push("At least one flow path is unresolved; inspect segment diagnostics.");
  if (bit.bit_loss_psi === null) issues.push("Bit pressure loss requires TFA, density, flow and an explicitly selected nozzle model.");
  if (tool === null || surface === null) issues.push("Tool and surface losses must be explicitly known to sum modeled SPP.");
  if (!validTvd) issues.push("ECD requires an explicit positive bottom TVD no greater than the assembled MD, using the same datum.");
  if (flow === 0 && ((tool ?? 0) > 0 || (surface ?? 0) > 0)) issues.push("Recorded loss inputs are nonzero at zero modeled flow; review conditions.");
  const recorded = pumps.standpipe_pressure_psi;
  return {
    engine_version: "1", basis: "source-power-law-preview", flow_gpm: flow, mud_weight_pcf: density,
    string_length_m: stringResult.total_length_m, tvd_m: validTvd ? tvd : null,
    pv_cp: rheology.pv_cp, yp_lb_100ft2: rheology.yp_lb_100ft2,
    pipe_fit: fits.pipe, annular_fit: fits.annular, tfa_in2: tfa,
    pipe_loss_psi: pipeLoss, annular_loss_psi: annularLoss, ...bit,
    tool_loss_psi: tool, surface_loss_psi: surface, modeled_total_psi: total, recorded_spp_psi: recorded,
    spp_difference_psi: total === null || recorded === null ? null : recorded - total,
    ecd_pcf: ecd, bit_pressure_share_pct: total !== null && total > 0 && bit.bit_loss_psi !== null ? finite(100 * bit.bit_loss_psi / total) : null,
    issues, pipe_segments: pipe, annular_segments: annulus,
  };
}
