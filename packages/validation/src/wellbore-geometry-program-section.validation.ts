import { z } from "zod";
import {
  hasWellboreUpdate,
  wellboreDepthSchema,
  wellboreDiameterSchema,
  wellboreRecordParamsSchema,
  wellboreRecordShape,
} from "./wellbore.validation";

const geometryProgramSectionShape = {
  planned_hole_diameter_inch: wellboreDiameterSchema,
  // Unspecified casing does not confirm an open-hole completion.
  planned_casing_od_inch: wellboreDiameterSchema.nullable(),
  // Intended ending measured depth; a starting depth is not inferred.
  planned_section_td_m: wellboreDepthSchema.positive(),
};

/** Complete planned WBG section, independent of actual geometry; validate again after merging PATCH. */
export const wellboreGeometryProgramSectionDataSchema = z
  .strictObject(geometryProgramSectionShape)
  .refine(
    ({ planned_casing_od_inch, planned_hole_diameter_inch }) =>
      planned_casing_od_inch === null ||
      planned_casing_od_inch < planned_hole_diameter_inch,
    {
      path: ["planned_casing_od_inch"],
      error:
        "Planned casing diameter must be smaller than planned hole diameter.",
    },
  );
export type WellboreGeometryProgramSectionData = z.infer<
  typeof wellboreGeometryProgramSectionDataSchema
>;

export const wellboreGeometryProgramSectionCreateSchema = z
  .strictObject({
    ...geometryProgramSectionShape,
    planned_casing_od_inch:
      geometryProgramSectionShape.planned_casing_od_inch.default(null),
  })
  .pipe(wellboreGeometryProgramSectionDataSchema);
export type WellboreGeometryProgramSectionCreate = z.input<
  typeof wellboreGeometryProgramSectionCreateSchema
>;

/** No defaults or full-record rules: omitted fields remain unchanged until merged by the service. */
export const wellboreGeometryProgramSectionUpdateSchema = z
  .strictObject(geometryProgramSectionShape)
  .partial()
  .refine(hasWellboreUpdate, { error: "Provide at least one mutable field." });
export type WellboreGeometryProgramSectionUpdate = z.infer<
  typeof wellboreGeometryProgramSectionUpdateSchema
>;
export const wellboreGeometryProgramSectionParamsSchema =
  wellboreRecordParamsSchema;
export type WellboreGeometryProgramSectionParams = z.infer<
  typeof wellboreGeometryProgramSectionParamsSchema
>;
export const wellboreGeometryProgramSectionSelectSchema =
  wellboreGeometryProgramSectionDataSchema.safeExtend(wellboreRecordShape);
export type WellboreGeometryProgramSectionSelect = z.infer<
  typeof wellboreGeometryProgramSectionSelectSchema
>;
export const wellboreGeometryProgramSectionListSchema = z.array(
  wellboreGeometryProgramSectionSelectSchema,
);
export type WellboreGeometryProgramSectionList = z.infer<
  typeof wellboreGeometryProgramSectionListSchema
>;
