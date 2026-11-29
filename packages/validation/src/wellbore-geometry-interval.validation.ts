import { z } from "zod";
import {
  hasWellboreUpdate,
  wellboreDepthSchema,
  wellboreDiameterSchema,
  wellboreGradeSchema,
  wellboreLinearWeightSchema,
  wellboreRecordParamsSchema,
  wellboreRecordShape,
} from "./wellbore.validation";

export const wellboreSectionTypes = [
  "conductor",
  "casing",
  "liner",
  "open-hole",
] as const;
export const wellboreSectionTypeSchema = z.enum(wellboreSectionTypes);
export type WellboreSectionType = z.infer<typeof wellboreSectionTypeSchema>;

const geometryIntervalShape = {
  section_type: wellboreSectionTypeSchema,
  top_md_m: wellboreDepthSchema,
  bottom_md_m: wellboreDepthSchema,
  outer_diameter_inch: wellboreDiameterSchema.nullable(),
  // For open hole this is the nominal drilled diameter, not necessarily a caliper measurement.
  bore_diameter_inch: wellboreDiameterSchema,
  linear_weight_lb_ft: wellboreLinearWeightSchema.nullable(),
  grade: wellboreGradeSchema.nullable(),
};

/** Complete actual interval from WBG, also used to validate the final merged PATCH state. */
export const wellboreGeometryIntervalDataSchema = z
  .strictObject(geometryIntervalShape)
  .refine(({ top_md_m, bottom_md_m }) => bottom_md_m > top_md_m, {
    path: ["bottom_md_m"],
    error: "Bottom measured depth must be greater than top measured depth.",
  })
  .refine(
    ({ outer_diameter_inch, bore_diameter_inch }) =>
      outer_diameter_inch === null || outer_diameter_inch > bore_diameter_inch,
    {
      path: ["outer_diameter_inch"],
      error: "Outside diameter must be greater than bore diameter.",
    },
  )
  .refine(
    ({ section_type, outer_diameter_inch }) =>
      section_type === "open-hole" || outer_diameter_inch !== null,
    {
      path: ["outer_diameter_inch"],
      error: "Outside diameter is required for tubular intervals.",
    },
  )
  .superRefine((data, ctx) => {
    // Changing to open hole must explicitly clear inherited tubular properties.
    if (data.section_type !== "open-hole") return;
    for (const field of [
      "outer_diameter_inch",
      "linear_weight_lb_ft",
      "grade",
    ] as const) {
      if (data[field] !== null)
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: "Open-hole intervals cannot contain tubular properties.",
        });
    }
  });
export type WellboreGeometryIntervalData = z.infer<
  typeof wellboreGeometryIntervalDataSchema
>;

export const wellboreGeometryIntervalCreateSchema = z
  .strictObject({
    ...geometryIntervalShape,
    outer_diameter_inch:
      geometryIntervalShape.outer_diameter_inch.default(null),
    linear_weight_lb_ft:
      geometryIntervalShape.linear_weight_lb_ft.default(null),
    grade: geometryIntervalShape.grade.default(null),
  })
  .pipe(wellboreGeometryIntervalDataSchema);
export type WellboreGeometryIntervalCreate = z.input<
  typeof wellboreGeometryIntervalCreateSchema
>;

/** Validate supplied fields only; the service must merge, then use DataSchema before writing. */
export const wellboreGeometryIntervalUpdateSchema = z
  .strictObject(geometryIntervalShape)
  .partial()
  .refine(hasWellboreUpdate, { error: "Provide at least one mutable field." });
export type WellboreGeometryIntervalUpdate = z.infer<
  typeof wellboreGeometryIntervalUpdateSchema
>;

export const wellboreGeometryIntervalParamsSchema = wellboreRecordParamsSchema;
export type WellboreGeometryIntervalParams = z.infer<
  typeof wellboreGeometryIntervalParamsSchema
>;

// Persisted grade strings may be blank in legacy data; response contracts preserve database validity.
export const wellboreGeometryIntervalSelectSchema =
  wellboreGeometryIntervalDataSchema.safeExtend({
    grade: z.string().max(50).nullable(),
    ...wellboreRecordShape,
  });
export type WellboreGeometryIntervalSelect = z.infer<
  typeof wellboreGeometryIntervalSelectSchema
>;
export const wellboreGeometryIntervalListSchema = z.array(
  wellboreGeometryIntervalSelectSchema,
);
export type WellboreGeometryIntervalList = z.infer<
  typeof wellboreGeometryIntervalListSchema
>;
