import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";

export const drillStringToolTypes = [
  "drill-pipe", "heavy-weight-drill-pipe", "drill-collar", "bit",
  "mud-motor", "mwd", "lwd", "stabilizer", "jar", "sub", "scraper",
  "whipstock", "other",
] as const;
export const drillStringLengthModes = ["fixed", "remainder"] as const;
export const drillStringGeometryModes = ["uniform-tubular", "unmodeled"] as const;

const length = wellboreNumericSchema(10, 2).min(0);
const diameter = wellboreNumericSchema(10, 6).positive();
const name = z.string().trim().min(1).max(255);
const componentShape = {
  name,
  tool_type: z.enum(drillStringToolTypes),
  is_bha: z.boolean(),
  length_mode: z.enum(drillStringLengthModes),
  length_m: length.nullable(),
  geometry_mode: z.enum(drillStringGeometryModes),
  outer_diameter_inch: diameter.nullable(),
  inner_diameter_inch: wellboreNumericSchema(10, 6).min(0).nullable(),
};

export const drillStringComponentSchema = z.strictObject(componentShape)
  .refine((value) => (value.length_mode === "fixed") === (value.length_m !== null), {
    path: ["length_m"], error: "Fixed lengths require a value; remainder lengths must be null.",
  })
  .refine((value) => value.outer_diameter_inch === null || value.inner_diameter_inch === null ||
    value.outer_diameter_inch > value.inner_diameter_inch, {
    path: ["inner_diameter_inch"], error: "Inside diameter must be smaller than outside diameter.",
  })
  .refine((value) => value.geometry_mode !== "uniform-tubular" ||
    (value.outer_diameter_inch !== null && value.inner_diameter_inch !== null), {
    path: ["geometry_mode"], error: "Uniform tubular geometry requires both diameters.",
  });

export const drillStringNozzleSchema = z.strictObject({
  size_32nd_inch: z.number().int().min(1).max(256),
  quantity: z.number().int().min(1).max(100),
});

const bitShape = {
  bit_type: name.nullable(),
  bit_size_inch: diameter.nullable(),
  manufacturer: name.nullable(),
  known_tfa_in2: wellboreNumericSchema(12, 6).positive().nullable(),
};

export const drillStringBitSchema = z.strictObject({
  ...bitShape,
  nozzles: z.array(drillStringNozzleSchema).max(256),
}).refine((bit) => new Set(bit.nozzles.map((nozzle) => nozzle.size_32nd_inch)).size === bit.nozzles.length, {
  path: ["nozzles"], error: "Combine nozzles of the same size into one quantity.",
});

const configurationShape = {
  name,
  description: z.string().nullable(),
  reference_length_m: length.nullable(),
  downhole_pressure_loss_psi: wellboreNumericSchema(12, 2).min(0).nullable(),
};

export const drillStringCreateSchema = z.strictObject({
  ...configurationShape,
  components: z.array(drillStringComponentSchema).min(1).max(200),
  bit: drillStringBitSchema.nullable(),
}).superRefine((configuration, ctx) => {
  const remainderIndexes = configuration.components.flatMap((component, index) =>
    component.length_mode === "remainder" ? [index] : [],
  );
  if (remainderIndexes.length === 0) return;
  if (remainderIndexes.length !== 1 || remainderIndexes[0] !== 0) {
    ctx.addIssue({ code: "custom", path: ["components"], message: "Only the first component may use remainder length." });
    return;
  }
  if (configuration.reference_length_m === null) {
    ctx.addIssue({ code: "custom", path: ["reference_length_m"], message: "A remainder component requires a reference length." });
    return;
  }
  const fixedCentimetres = configuration.components.reduce(
    (sum, component) => sum + Math.round((component.length_m ?? 0) * 100), 0,
  );
  if (fixedCentimetres > Math.round(configuration.reference_length_m * 100)) {
    ctx.addIssue({ code: "custom", path: ["reference_length_m"], message: "Fixed lengths exceed the reference length." });
  }
});
export type DrillStringCreate = z.infer<typeof drillStringCreateSchema>;

const timestamp = z.iso.datetime({ offset: true });
export const drillStringSummarySchema = z.strictObject({
  ...configurationShape,
  id: z.uuid(),
  well_id: z.uuid(),
  revision: z.number().int().positive(),
  supersedes_id: z.uuid().nullable(),
  created_at: timestamp,
  updated_at: timestamp,
});
export const drillStringSelectSchema = drillStringSummarySchema.extend({
  successor_id: z.uuid().nullable(),
  components: z.array(drillStringComponentSchema),
  bit: drillStringBitSchema.nullable(),
});
export type DrillString = z.infer<typeof drillStringSelectSchema>;
export const drillStringParamsSchema = z.strictObject({ wellId: z.uuid(), configurationId: z.uuid() });
export const drillStringWellParamsSchema = z.strictObject({ wellId: z.uuid() });
const paginationNumber = z.union([z.string().trim().min(1), z.number()]).pipe(z.coerce.number<string | number>().int().min(1));
export const drillStringListQuerySchema = z.object({
  page: paginationNumber.pipe(z.number().max(100_000)).default(1),
  page_size: paginationNumber.pipe(z.number().max(100)).default(20),
});
export type DrillStringListQuery = z.infer<typeof drillStringListQuerySchema>;
export const drillStringListResponseSchema = z.strictObject({
  data: z.array(drillStringSummarySchema),
  meta: z.strictObject({
    page: z.number().int().positive(),
    page_size: z.number().int().positive(),
    has_next: z.boolean(),
  }),
});
