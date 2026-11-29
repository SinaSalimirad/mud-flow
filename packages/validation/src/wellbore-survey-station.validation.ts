import { z } from "zod";
import {
  hasWellboreUpdate,
  wellboreDepthSchema,
  wellboreNumericSchema,
  wellboreRecordParamsSchema,
  wellboreRecordShape,
} from "./wellbore.validation";

/** Complete measured Incl station; no zero-depth first station or north reference is inferred. */
export const wellboreSurveyStationDataSchema = z.strictObject({
  md_m: wellboreDepthSchema,
  // Upward-directed trajectories are valid: inclination can exceed 90°.
  inclination_deg: wellboreNumericSchema(6, 3).min(0).max(180, {
    error: "Inclination must be between 0 and 180 degrees.",
  }),
  // 360° duplicates 0° but invalid input is rejected rather than normalized.
  azimuth_deg: wellboreNumericSchema(6, 3).min(0).lt(360, {
    error:
      "Azimuth must be greater than or equal to 0 and less than 360 degrees.",
  }),
});
export type WellboreSurveyStationData = z.infer<
  typeof wellboreSurveyStationDataSchema
>;
export const wellboreSurveyStationCreateSchema =
  wellboreSurveyStationDataSchema;
export type WellboreSurveyStationCreate = z.input<
  typeof wellboreSurveyStationCreateSchema
>;
export const wellboreSurveyStationUpdateSchema = wellboreSurveyStationDataSchema
  .partial()
  .refine(hasWellboreUpdate, { error: "Provide at least one mutable field." });
export type WellboreSurveyStationUpdate = z.infer<
  typeof wellboreSurveyStationUpdateSchema
>;
export const wellboreSurveyStationParamsSchema = wellboreRecordParamsSchema;
export type WellboreSurveyStationParams = z.infer<
  typeof wellboreSurveyStationParamsSchema
>;
export const wellboreSurveyStationSelectSchema =
  wellboreSurveyStationDataSchema.extend(wellboreRecordShape);
export type WellboreSurveyStationSelect = z.infer<
  typeof wellboreSurveyStationSelectSchema
>;
export const wellboreSurveyStationListSchema = z.array(
  wellboreSurveyStationSelectSchema,
);
export type WellboreSurveyStationList = z.infer<
  typeof wellboreSurveyStationListSchema
>;
