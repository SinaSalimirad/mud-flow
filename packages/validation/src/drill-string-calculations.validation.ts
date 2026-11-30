import { z } from "zod";

const nonnegative = z.number().nonnegative();
const volume = nonnegative.nullable();
const position = z.number().int().positive();
export const drillStringComponentResultSchema = z.strictObject({
  position,
  length_m: nonnegative,
  top_md_m: nonnegative,
  bottom_md_m: nonnegative,
  internal_bbl: volume,
  steel_bbl: volume,
  closed_bbl: volume,
});

export const drillStringCalculationSchema = z.strictObject({
  engine_version: z.literal("1"),
  components: z.array(drillStringComponentResultSchema),
  total_length_m: nonnegative,
  bha_length_m: nonnegative,
  internal_bbl: volume,
  steel_bbl: volume,
  closed_bbl: volume,
  modeled_internal_bbl: nonnegative,
  modeled_steel_bbl: nonnegative,
  modeled_closed_bbl: nonnegative,
  unmodeled_positions: z.array(position),
  tfa: z.strictObject({
    known_in2: volume,
    nozzle_in2: volume,
    effective_in2: volume,
    source: z.enum(["known", "nozzles", "unknown"]),
  }),
});
export type DrillStringCalculation = z.infer<typeof drillStringCalculationSchema>;
export type DrillStringComponentResult = z.infer<typeof drillStringComponentResultSchema>;

export const drillStringAnnularResultSchema = z.strictObject({
  engine_version: z.literal("1"),
  basis: z.literal("current-actual-geometry-from-md-zero"),
  annular_bbl: volume,
  modeled_annular_bbl: nonnegative,
  covered_length_m: nonnegative,
  unresolved_length_m: nonnegative,
  segments: z.array(z.strictObject({
    position,
    top_md_m: nonnegative,
    bottom_md_m: nonnegative,
    bore_diameter_inch: volume,
    annular_bbl: volume,
    issue: z.enum(["missing-geometry", "ambiguous-geometry", "unmodeled-tool", "no-clearance"]).nullable(),
  })),
});
export type DrillStringAnnularResult = z.infer<typeof drillStringAnnularResultSchema>;
