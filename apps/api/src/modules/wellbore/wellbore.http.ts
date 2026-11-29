import { wellboreWellParamsSchema } from "validation";
import { z } from "zod";

// HTTP paths use camelCase identifiers while persisted fields and request bodies stay snake_case.
export const wellboreWellHttpParamsSchema = z.strictObject({
  wellId: wellboreWellParamsSchema.shape.well_id,
});

export const wellboreHttpErrorSchema = z.strictObject({
  code: z.string(),
  message: z.string(),
});
export const wellboreHttpErrorResponses = {
  400: wellboreHttpErrorSchema,
  404: wellboreHttpErrorSchema,
  422: wellboreHttpErrorSchema,
  500: wellboreHttpErrorSchema,
};

/** Standard Schema validates before JSON serialization, so serialize timestamps at the HTTP boundary. */
export function serializeWellboreRecord<
  T extends { created_at: Date; updated_at: Date },
>(record: T) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
  };
}

// A 204 has no payload or JSON schema. Document DELETE responses directly because
// JSON Schema cannot represent JavaScript undefined as response content.
export const wellboreDeleteResponses = {
  204: { description: "Deleted successfully. No response body." },
  ...Object.fromEntries(
    Object.entries({
      ...wellboreHttpErrorResponses,
      409: wellboreHttpErrorSchema,
    }).map(([status, schema]) => [
      status,
      {
        description: `Error response (${status}).`,
        content: { "application/json": { schema: z.toJSONSchema(schema) } },
      },
    ]),
  ),
};
