import type { DrillStringAnnularResult, DrillStringCalculation, DrillStringCreate } from "validation";
import { cylinderVolumeBbl } from "../units";

type Geometry = {
  section_type: "conductor" | "casing" | "liner" | "open-hole";
  top_md_m: number;
  bottom_md_m: number;
  outer_diameter_inch: number | null;
  bore_diameter_inch: number;
};
type Segment = DrillStringAnnularResult["segments"][number];

// Only accept overlapping intervals that can represent physically nested tubulars.
function effectiveBore(intervals: Geometry[]) {
  if (!intervals.length) return { bore: null, issue: "missing-geometry" as const };
  const ordered = [...intervals].sort((a, b) => a.bore_diameter_inch - b.bore_diameter_inch);
  for (let index = 0; index < ordered.length - 1; index++) {
    const inner = ordered[index];
    const outer = ordered[index + 1];
    if (!inner || !outer || inner.section_type === "open-hole" ||
      inner.outer_diameter_inch === null ||
      inner.outer_diameter_inch > outer.bore_diameter_inch ||
      inner.bore_diameter_inch >= outer.bore_diameter_inch)
      return { bore: null, issue: "ambiguous-geometry" as const };
  }
  return { bore: ordered[0]?.bore_diameter_inch ?? null, issue: null };
}

function segmentVolume(
  component: DrillStringCreate["components"][number],
  intervals: Geometry[],
  length: number,
): Pick<Segment, "bore_diameter_inch" | "annular_bbl" | "issue"> {
  const { bore, issue } = effectiveBore(intervals);
  if (issue || bore === null)
    return { bore_diameter_inch: null, annular_bbl: null, issue: issue ?? "missing-geometry" };
  const od = component.outer_diameter_inch;
  if (component.geometry_mode !== "uniform-tubular" || od === null)
    return { bore_diameter_inch: bore, annular_bbl: null, issue: "unmodeled-tool" };
  if (od >= bore) return { bore_diameter_inch: bore, annular_bbl: null, issue: "no-clearance" };
  return {
    bore_diameter_inch: bore,
    annular_bbl: cylinderVolumeBbl(bore, length) - cylinderVolumeBbl(od, length),
    issue: null,
  };
}

// Preview assumes the string starts at MD zero and uses current actual geometry.
// No result is claimed for missing, conflicting, or unmodeled intervals.
export function calculateAnnularVolume(
  input: DrillStringCreate,
  calculation: DrillStringCalculation,
  geometry: Geometry[],
): DrillStringAnnularResult {
  const segments: Segment[] = [];
  let modeled = 0;
  let coveredCm = 0;
  let unresolvedCm = 0;
  for (const row of calculation.components) {
    const component = input.components[row.position - 1];
    if (!component || row.length_m === 0) continue;
    const start = Math.round(row.top_md_m * 100);
    const end = Math.round(row.bottom_md_m * 100);
    const relevant = geometry.filter((interval) => interval.bottom_md_m > row.top_md_m && interval.top_md_m < row.bottom_md_m);
    const boundaries = new Set([start, end]);
    for (const interval of relevant) {
      boundaries.add(Math.max(start, Math.round(interval.top_md_m * 100)));
      boundaries.add(Math.min(end, Math.round(interval.bottom_md_m * 100)));
    }
    const depths = [...boundaries].sort((a, b) => a - b);
    for (let index = 1; index < depths.length; index++) {
      const top = depths[index - 1];
      const bottom = depths[index];
      if (top === undefined || bottom === undefined || bottom <= top) continue;
      const active = relevant.filter((interval) => interval.top_md_m <= top / 100 && interval.bottom_md_m >= bottom / 100);
      const result = segmentVolume(component, active, (bottom - top) / 100);
      segments.push({ position: row.position, top_md_m: top / 100, bottom_md_m: bottom / 100, ...result });
      if (result.annular_bbl === null) unresolvedCm += bottom - top;
      else { modeled += result.annular_bbl; coveredCm += bottom - top; }
    }
  }
  return {
    engine_version: "1",
    basis: "current-actual-geometry-from-md-zero",
    annular_bbl: unresolvedCm ? null : modeled,
    modeled_annular_bbl: modeled,
    covered_length_m: coveredCm / 100,
    unresolved_length_m: unresolvedCm / 100,
    segments,
  };
}
