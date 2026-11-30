import type { DrillStringCalculation, DrillStringComponentResult, DrillStringCreate } from "validation";
import { circularArea, cylinderVolumeBbl } from "../units";

type Component = DrillStringCreate["components"][number];
type Bit = DrillStringCreate["bit"];

function resolveLengths(input: DrillStringCreate) {
  const fixedCentimetres = input.components.reduce(
    (sum, component) => sum + Math.round((component.length_m ?? 0) * 100), 0,
  );
  return input.components.map((component) =>
    component.length_mode === "fixed"
      ? Math.round((component.length_m ?? 0) * 100)
      : Math.round((input.reference_length_m ?? 0) * 100) - fixedCentimetres,
  );
}

function componentVolumes(component: Component, lengthM: number) {
  if (lengthM === 0) return { internal_bbl: 0, steel_bbl: 0, closed_bbl: 0 };
  const { outer_diameter_inch: od, inner_diameter_inch: id } = component;
  if (component.geometry_mode !== "uniform-tubular" || od === null || id === null)
    return { internal_bbl: null, steel_bbl: null, closed_bbl: null };
  const closed = cylinderVolumeBbl(od, lengthM);
  const internal = cylinderVolumeBbl(id, lengthM);
  return { internal_bbl: internal, steel_bbl: closed - internal, closed_bbl: closed };
}

function totalFlowArea(bit: Bit): DrillStringCalculation["tfa"] {
  const known = bit?.known_tfa_in2 ?? null;
  const nozzles = bit?.nozzles ?? [];
  const calculated = nozzles.length ? nozzles.reduce(
    (sum, nozzle) => sum + circularArea(nozzle.size_32nd_inch / 32) * nozzle.quantity, 0,
  ) : null;
  return {
    known_in2: known,
    nozzle_in2: calculated,
    effective_in2: known ?? calculated,
    source: known !== null ? "known" : calculated !== null ? "nozzles" : "unknown",
  };
}

// Inputs must satisfy drillStringCreateSchema. Lengths are accumulated as integer centimetres.
export function calculateDrillString(input: DrillStringCreate): DrillStringCalculation {
  const lengths = resolveLengths(input);
  const rows: DrillStringComponentResult[] = [];
  let depth = 0;
  let bha = 0;
  let internal = 0;
  let steel = 0;
  let closed = 0;
  const unresolved: number[] = [];
  for (const [index, component] of input.components.entries()) {
    const length = lengths[index] ?? 0;
    const volumes = componentVolumes(component, length / 100);
    rows.push({
      position: index + 1,
      length_m: length / 100,
      top_md_m: depth / 100,
      bottom_md_m: (depth + length) / 100,
      ...volumes,
    });
    depth += length;
    if (component.is_bha) bha += length;
    if (volumes.internal_bbl === null) unresolved.push(index + 1);
    internal += volumes.internal_bbl ?? 0;
    steel += volumes.steel_bbl ?? 0;
    closed += volumes.closed_bbl ?? 0;
  }
  return {
    engine_version: "1",
    components: rows,
    total_length_m: depth / 100,
    bha_length_m: bha / 100,
    internal_bbl: unresolved.length ? null : internal,
    steel_bbl: unresolved.length ? null : steel,
    closed_bbl: unresolved.length ? null : closed,
    modeled_internal_bbl: internal,
    modeled_steel_bbl: steel,
    modeled_closed_bbl: closed,
    unmodeled_positions: unresolved,
    tfa: totalFlowArea(input.bit),
  };
}
