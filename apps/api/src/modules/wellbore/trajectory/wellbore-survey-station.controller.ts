import { Elysia } from "elysia";
import {
  wellboreSurveyStationCreateSchema,
  wellboreSurveyStationListSchema,
  wellboreSurveyStationParamsSchema,
  wellboreSurveyStationSelectSchema,
  wellboreSurveyStationUpdateSchema,
} from "validation";
import {
  serializeWellboreRecord,
  wellboreDeleteResponses,
  wellboreHttpErrorResponses,
  wellboreHttpErrorSchema,
  wellboreWellHttpParamsSchema,
} from "../wellbore.http";
import * as service from "./wellbore-survey-station.service";

const recordParamsSchema = wellboreWellHttpParamsSchema.extend({
  stationId: wellboreSurveyStationParamsSchema.shape.id,
});
const engineeringDescription =
  "Measured trajectory inputs, without calculated trajectory results. MD is measured metres from the applicable datum. Inclination is degrees from downward vertical (0–180); azimuth is clockwise degrees in [0, 360) from the applicable north reference. No datum or north reference is inferred. Maximum decimal places: measured depth 2, angles 3.";

/** Controlled development only: authentication and authorization have not been implemented. */
export const surveyStationsController = new Elysia({
  name: "wellbore-survey-station-controller",
  prefix: "/wells/:wellId/survey-stations",
})
  .get(
    "",
    async ({ params }) =>
      (await service.findMany(params.wellId)).map(serializeWellboreRecord),
    {
      params: wellboreWellHttpParamsSchema,
      response: {
        200: wellboreSurveyStationListSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Survey"],
        operationId: "listWellboreSurveyStations",
        summary: "List survey stations",
        description:
          engineeringDescription +
          " All stations are returned in measured-depth order without silent truncation. An existing empty well returns an empty array.",
      },
    },
  )
  .get(
    "/:stationId",
    async ({ params }) =>
      serializeWellboreRecord(
        await service.findById(params.wellId, params.stationId),
      ),
    {
      params: recordParamsSchema,
      response: {
        200: wellboreSurveyStationSelectSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Survey"],
        operationId: "getWellboreSurveyStation",
        summary: "Get a survey station",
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
      body: wellboreSurveyStationCreateSchema.meta({
        description: engineeringDescription,
        examples: [{ md_m: 1500, inclination_deg: 35.125, azimuth_deg: 45 }],
      }),
      response: {
        201: wellboreSurveyStationSelectSchema,
        409: wellboreHttpErrorSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Survey"],
        operationId: "createWellboreSurveyStation",
        summary: "Create a survey station",
        description:
          engineeringDescription +
          " Well ownership comes exclusively from the URL.",
      },
    },
  )
  .patch(
    "/:stationId",
    async ({ params, body }) =>
      serializeWellboreRecord(
        await service.update(params.wellId, params.stationId, body),
      ),
    {
      params: recordParamsSchema,
      parse: "json",
      body: wellboreSurveyStationUpdateSchema,
      response: {
        200: wellboreSurveyStationSelectSchema,
        409: wellboreHttpErrorSchema,
        ...wellboreHttpErrorResponses,
      },
      detail: {
        tags: ["Wellbore Survey"],
        operationId: "updateWellboreSurveyStation",
        summary: "Update a survey station",
        description:
          engineeringDescription +
          " Omitted fields remain unchanged; explicit null clears nullable fields. The service validates the complete merged state in a locked transaction.",
      },
    },
  )
  .delete(
    "/:stationId",
    async ({ params, status }) => {
      await service.remove(params.wellId, params.stationId);
      return status(204, undefined);
    },
    {
      params: recordParamsSchema,
      detail: {
        tags: ["Wellbore Survey"],
        operationId: "deleteWellboreSurveyStation",
        responses: wellboreDeleteResponses,
        summary: "Delete a survey station",
        description:
          "Delete the record belonging to this well. Returns no response body.",
      },
    },
  );
