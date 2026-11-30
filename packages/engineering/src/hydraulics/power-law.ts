import type { HydraulicSegment, MudPropertySample } from "validation";

export type PowerLawFit = { n: number; k_field: number };
export type FlowResult = Pick<HydraulicSegment, "velocity_ft_min" | "reynolds" | "regime" | "loss_psi" | "issue">;

function fit(high: number | null, low: number | null, factor: number, shear: number): PowerLawFit | null {
  if (high === null || low === null || low <= 0 || high <= low) return null;
  const n = factor * Math.log10(high / low);
  if (!Number.isFinite(n) || n <= 0 || n > 1) return null;
  const k = 5.11 * (shear === 511 ? low : high) / shear ** n;
  return Number.isFinite(k) && k > 0 ? { n, k_field: k } : null;
}

// DMR O402:O405: separate high-shear pipe and low-shear annular correlations.
// Use the unrounded exponent consistently rather than cached rounded helper cells.
export function fitPowerLaw(sample: MudPropertySample) {
  return {
    pipe: fit(sample.rpm_600, sample.rpm_300, 3.32, 511),
    annular: fit(sample.rpm_100, sample.rpm_3, 0.657, 170.2),
  };
}

export function unresolved(issue: NonNullable<HydraulicSegment["issue"]>, velocity: number | null = null): FlowResult {
  return { velocity_ft_min: velocity, reynolds: null, regime: "unknown", loss_psi: null, issue };
}

export function segmentFlow(input: {
  kind: "pipe" | "annulus";
  outer: number;
  inner: number;
  length_m: number;
  flow_gpm: number | null;
  density_pcf: number | null;
  fit: PowerLawFit | null;
}): FlowResult {
  const { kind, outer, inner, length_m: length, flow_gpm: flow, density_pcf: density, fit: rheology } = input;
  if (outer <= inner || inner < 0) return unresolved("no-flow-path");
  if (flow === null) return unresolved("missing-flow");
  const velocity = 24.48 * flow / (outer ** 2 - inner ** 2);
  if (!Number.isFinite(velocity)) return unresolved("numeric-limit");
  if (flow === 0) return { velocity_ft_min: 0, reynolds: 0, regime: "static", loss_psi: 0, issue: null };
  if (density === null || density <= 0) return unresolved("missing-density", velocity);
  if (!rheology) return unresolved("invalid-rheology", velocity);

  const gap = outer - inner;
  const { n, k_field: k } = rheology;
  const annulus = kind === "annulus";
  const shearFactor = annulus ? (2 * n + 1) / (3 * n) : (3 * n + 1) / (4 * n);
  const viscosity = 100 * k * ((annulus ? 2.4 : 1.6) * velocity / gap) ** (n - 1) * shearFactor ** n;
  const ppg = density * 231 / 1728;
  const reynolds = 15.467 * velocity * gap * ppg / viscosity;
  if (!Number.isFinite(reynolds) || reynolds <= 0 || !Number.isFinite(viscosity) || viscosity <= 0)
    return unresolved("numeric-limit", velocity);
  if (reynolds >= 2100 && reynolds <= 4100)
    return { velocity_ft_min: velocity, reynolds, regime: "transition", loss_psi: null, issue: "transition-unsupported" };
  const laminar = reynolds < 2100;
  const friction = laminar ? (annulus ? 24 : 16) / reynolds :
    ((Math.log10(n) + 3.93) / 50) / reynolds ** ((1.75 - Math.log10(n)) / 7);
  const loss = friction * velocity ** 2 * ppg * (length / 0.3048) / (92916 * gap);
  if (!Number.isFinite(loss) || loss < 0) return unresolved("numeric-limit", velocity);
  return { velocity_ft_min: velocity, reynolds, regime: laminar ? "laminar" : "turbulent", loss_psi: loss, issue: null };
}
