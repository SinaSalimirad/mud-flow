import { z } from "zod";

/** Count decimal places from the number's decimal representation, including exponents. */
function decimalPlaces(value: number): number {
  const [coefficient = "", exponent = "0"] = value.toString().split("e");
  const fraction = coefficient.split(".")[1] ?? "";
  return Math.max(0, fraction.length - Number(exponent));
}

/** Match numeric(p,s) without binary floating-point modulo, coercion, or rounding. */
export function wellboreNumericSchema(precision: number, scale: number) {
  const maximum = Number(
    `${"9".repeat(precision - scale)}.${"9".repeat(scale)}`,
  );
  return z
    .number()
    .min(-maximum)
    .max(maximum)
    .refine((value) => decimalPlaces(value) <= scale, {
      error: `Use at most ${scale} decimal places.`,
    });
}

export const wellboreDepthSchema = wellboreNumericSchema(8, 2).min(0);
export const wellboreDiameterSchema = wellboreNumericSchema(8, 4).positive();
export const wellboreLinearWeightSchema = wellboreNumericSchema(
  6,
  2,
).positive();
export const wellboreGradeSchema = z
  .string()
  .max(50)
  .refine((value) => value.trim().length > 0, {
    error: "Grade must not be blank.",
  });

export const wellboreWellParamsSchema = z.strictObject({ well_id: z.uuid() });
export type WellboreWellParams = z.infer<typeof wellboreWellParamsSchema>;
export const wellboreRecordParamsSchema = wellboreWellParamsSchema.extend({
  id: z.uuid(),
});
export type WellboreRecordParams = z.infer<typeof wellboreRecordParamsSchema>;

// JSON serialization of persisted timestamps produces ISO strings; numerics remain numbers.
export const wellboreRecordShape = {
  id: z.uuid(),
  well_id: z.uuid(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
};

// PATCH schemas check supplied fields; Data schemas check merged editable fields without record metadata.
// Existence, unique depths, and cross-record geometry analysis remain database/service responsibilities.
export function hasWellboreUpdate(values: Record<string, unknown>): boolean {
  return Object.values(values).some((value) => value !== undefined);
}
