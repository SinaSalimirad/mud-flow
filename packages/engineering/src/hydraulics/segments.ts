import type { DrillStringAnnularResult, DrillStringCalculation, DrillStringCreate, HydraulicSegment } from "validation";
import { type PowerLawFit, segmentFlow, unresolved } from "./power-law";

type FlowContext = { flow_gpm: number | null; density_pcf: number | null; fit: PowerLawFit | null };

export function pipeSegments(input: DrillStringCreate, calculation: DrillStringCalculation, context: FlowContext): HydraulicSegment[] {
  return calculation.components.flatMap((row) => {
    const component = input.components[row.position - 1];
    if (!component || row.length_m === 0) return [];
    const id = component.inner_diameter_inch;
    const flow = component.geometry_mode !== "uniform-tubular" ? unresolved("unmodeled-tool") :
      id === null || id <= 0 ? unresolved("no-flow-path") :
      segmentFlow({ ...context, kind: "pipe", outer: id, inner: 0, length_m: row.length_m });
    return [{
      position: row.position, name: component.name, top_md_m: row.top_md_m, bottom_md_m: row.bottom_md_m,
      inner_diameter_inch: 0, outer_diameter_inch: id, ...flow,
    }];
  });
}

export function annularSegments(input: DrillStringCreate, annular: DrillStringAnnularResult, context: FlowContext): HydraulicSegment[] {
  return annular.segments.flatMap((row) => {
    const component = input.components[row.position - 1];
    if (!component) return [];
    const od = component.outer_diameter_inch;
    const bore = row.bore_diameter_inch;
    const flow = row.issue ? unresolved(row.issue) :
      bore === null || od === null ? unresolved("missing-geometry") :
      segmentFlow({ ...context, kind: "annulus", outer: bore, inner: od, length_m: row.bottom_md_m - row.top_md_m });
    return [{
      position: row.position, name: component.name, top_md_m: row.top_md_m, bottom_md_m: row.bottom_md_m,
      inner_diameter_inch: od, outer_diameter_inch: bore, ...flow,
    }];
  });
}

export function completeLoss(rows: HydraulicSegment[]) {
  if (!rows.length || rows.some((row) => row.loss_psi === null)) return null;
  const total = rows.reduce((sum, row) => sum + (row.loss_psi ?? 0), 0);
  return Number.isFinite(total) ? total : null;
}
