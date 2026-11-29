import { Elysia } from "elysia";
import {
  wellboreGeometryProgramSectionCreateSchema,
  wellboreGeometryProgramSectionListSchema,
  wellboreGeometryProgramSectionParamsSchema,
  wellboreGeometryProgramSectionSelectSchema,
  wellboreGeometryProgramSectionUpdateSchema,
} from "validation";
import {
  serializeWellboreRecord,
  wellboreDeleteResponses,
  wellboreHttpErrorResponses,
  wellboreHttpErrorSchema,
  wellboreWellHttpParamsSchema,
} from "../wellbore.http";
import * as service from "./wellbore-geometry-program-section.service";

const recordParamsSchema = wellboreWellHttpParamsSchema.extend({
  sectionId: wellboreGeometryProgramSectionParamsSchema.shape.id,
});
const engineeringDescription =
  "Planned drilling and casing geometry, independent of actual geometry. Hole/casing diameters are inches; section TD is ending measured depth in metres. Null casing OD means unspecified, not a confirmed open-hole completion. Maximum decimal places: depths 2, diameters 4.";

/** Controlled development only: authentication and authorization have not been implemented. */
export const geometryProgramSectionsController = new Elysia({
  name: "wellbore-geometry-program-section-controller",
  prefix: "/wells/:wellId/geometry/program-sections",
})
  .get(
    "",
    async ({ params }) =>
      (await service.findMany(params.wellId)).map(serializeWellboreRecord),
    {
      params: wellboreWellHttpParamsSchema,
      response: {
        200: wellboreGeometryProgramSectionListSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Geometry Program"],
        operationId: "listWellboreGeometryProgramSections",
        summary: "List planned geometry sections",
        description:
          engineeringDescription +
          " Ordered by planned ending measured depth. An existing empty well returns an empty array.",
      },
    },
  )
  .get(
    "/:sectionId",
    async ({ params }) =>
      serializeWellboreRecord(
        await service.findById(params.wellId, params.sectionId),
      ),
    {
      params: recordParamsSchema,
      response: {
        200: wellboreGeometryProgramSectionSelectSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Geometry Program"],
        operationId: "getWellboreGeometryProgramSection",
        summary: "Get a planned geometry section",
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
      body: wellboreGeometryProgramSectionCreateSchema.meta({
        description: engineeringDescription,
        examples: [
          {
            planned_hole_diameter_inch: 12.25,
            planned_casing_od_inch: 9.625,
            planned_section_td_m: 2300,
          },
        ],
      }),
      response: {
        201: wellboreGeometryProgramSectionSelectSchema,
        409: wellboreHttpErrorSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Geometry Program"],
        operationId: "createWellboreGeometryProgramSection",
        summary: "Create a planned geometry section",
        description:
          engineeringDescription +
          " Well ownership comes exclusively from the URL.",
      },
    },
  )
  .patch(
    "/:sectionId",
    async ({ params, body }) =>
      serializeWellboreRecord(
        await service.update(params.wellId, params.sectionId, body),
      ),
    {
      params: recordParamsSchema,
      parse: "json",
      body: wellboreGeometryProgramSectionUpdateSchema,
      response: {
        200: wellboreGeometryProgramSectionSelectSchema,
        409: wellboreHttpErrorSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Geometry Program"],
        operationId: "updateWellboreGeometryProgramSection",
        summary: "Update a planned geometry section",
        description:
          engineeringDescription +
          " Omitted fields remain unchanged; explicit null clears nullable fields. The service validates the complete merged state in a locked transaction.",
      },
    },
  )
  .delete(
    "/:sectionId",
    async ({ params, status }) => {
      await service.remove(params.wellId, params.sectionId);
      return status(204, undefined);
    },
    {
      params: recordParamsSchema,
      detail: {
        tags: ["Wellbore Geometry Program"],
        operationId: "deleteWellboreGeometryProgramSection",
        responses: wellboreDeleteResponses,
        summary: "Delete a planned geometry section",
        description:
          "Delete the record belonging to this well. Returns no response body.",
      },
    },
  );
