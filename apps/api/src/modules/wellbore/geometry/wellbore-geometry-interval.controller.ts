import { Elysia } from "elysia";
import {
  wellboreGeometryIntervalCreateSchema,
  wellboreGeometryIntervalListSchema,
  wellboreGeometryIntervalParamsSchema,
  wellboreGeometryIntervalSelectSchema,
  wellboreGeometryIntervalUpdateSchema,
} from "validation";
import {
  serializeWellboreRecord,
  wellboreDeleteResponses,
  wellboreHttpErrorResponses,
  wellboreHttpErrorSchema,
  wellboreWellHttpParamsSchema,
} from "../wellbore.http";
import * as service from "./wellbore-geometry-interval.service";

const recordParamsSchema = wellboreWellHttpParamsSchema.extend({
  intervalId: wellboreGeometryIntervalParamsSchema.shape.id,
});
const engineeringDescription =
  "Actual physical geometry, independent of the planned program. Depths are measured metres; diameters are inches; tubular weight is lb/ft. Nested tubular intervals may overlap. Tubular intervals require an outside diameter greater than the bore diameter. Open-hole intervals must have absent or null outside diameter, weight, and grade. Open-hole bore diameter is nominal, not necessarily caliper measured. Maximum decimal places: depths and weight 2, diameters 4.";

/** Controlled development only: authentication and authorization have not been implemented. */
export const geometryIntervalsController = new Elysia({
  name: "wellbore-geometry-interval-controller",
  prefix: "/wells/:wellId/geometry/intervals",
})
  .get(
    "",
    async ({ params }) =>
      (await service.findMany(params.wellId)).map(serializeWellboreRecord),
    {
      params: wellboreWellHttpParamsSchema,
      response: {
        200: wellboreGeometryIntervalListSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Geometry"],
        operationId: "listWellboreGeometryIntervals",
        summary: "List geometry intervals",
        description:
          engineeringDescription +
          " Ordered by top measured depth, bottom measured depth, and ID. An existing empty well returns an empty array.",
      },
    },
  )
  .get(
    "/:intervalId",
    async ({ params }) =>
      serializeWellboreRecord(
        await service.findById(params.wellId, params.intervalId),
      ),
    {
      params: recordParamsSchema,
      response: {
        200: wellboreGeometryIntervalSelectSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Geometry"],
        operationId: "getWellboreGeometryInterval",
        summary: "Get a geometry interval",
        description:
          engineeringDescription +
          " The record must belong to the requested well.",
      },
    },
  )
  .post(
    "",
    async ({ params, body, status }) =>
      status(
        201,
        serializeWellboreRecord(await service.create(params.wellId, body)),
      ),
    {
      params: wellboreWellHttpParamsSchema,
      parse: "json",
      body: wellboreGeometryIntervalCreateSchema.meta({
        description: engineeringDescription,
        examples: [
          {
            section_type: "liner",
            top_md_m: 1500,
            bottom_md_m: 2283,
            outer_diameter_inch: 9.625,
            bore_diameter_inch: 8.625,
            linear_weight_lb_ft: 47,
            grade: "P110",
          },
        ],
      }),
      response: {
        201: wellboreGeometryIntervalSelectSchema,
        409: wellboreHttpErrorSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Geometry"],
        operationId: "createWellboreGeometryInterval",
        summary: "Create a geometry interval",
        description:
          engineeringDescription +
          " Well ownership comes exclusively from the URL.",
      },
    },
  )
  .patch(
    "/:intervalId",
    async ({ params, body }) =>
      serializeWellboreRecord(
        await service.update(params.wellId, params.intervalId, body),
      ),
    {
      params: recordParamsSchema,
      parse: "json",
      body: wellboreGeometryIntervalUpdateSchema,
      response: {
        200: wellboreGeometryIntervalSelectSchema,
        409: wellboreHttpErrorSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Geometry"],
        operationId: "updateWellboreGeometryInterval",
        summary: "Update a geometry interval",
        description:
          engineeringDescription +
          " Omitted fields remain unchanged; explicit null clears nullable fields. The service validates the complete merged state in a locked transaction.",
      },
    },
  )
  .delete(
    "/:intervalId",
    async ({ params, status }) => {
      await service.remove(params.wellId, params.intervalId);
      return status(204, undefined);
    },
    {
      params: recordParamsSchema,
      detail: {
        tags: ["Wellbore Geometry"],
        operationId: "deleteWellboreGeometryInterval",
        responses: wellboreDeleteResponses,
        summary: "Delete a geometry interval",
        description:
          "Delete the record belonging to this well. Returns no response body.",
      },
    },
  );
