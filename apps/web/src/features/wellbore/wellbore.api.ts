import { queryOptions } from "@tanstack/react-query";
import {
  type WellboreGeometryIntervalCreate,
  type WellboreGeometryIntervalUpdate,
  type WellboreGeometryProgramSectionCreate,
  type WellboreGeometryProgramSectionUpdate,
  type WellboreSurveyStationCreate,
  type WellboreSurveyStationUpdate,
  wellboreGeometryIntervalCreateSchema,
  wellboreGeometryIntervalListSchema,
  wellboreGeometryIntervalSelectSchema,
  wellboreGeometryProgramSectionCreateSchema,
  wellboreGeometryProgramSectionListSchema,
  wellboreGeometryProgramSectionSelectSchema,
  wellboreSurveyStationListSchema,
  wellboreSurveyStationSelectSchema,
} from "validation";
import { checkResponse, getApi, readResponse } from "@/lib/api-client";

export const wellboreKeys = {
  intervals: (wellId: string) => ["wellbore", wellId, "intervals"] as const,
  program: (wellId: string) =>
    ["wellbore", wellId, "program-sections"] as const,
  survey: (wellId: string) => ["wellbore", wellId, "survey-stations"] as const,
};

function intervals(wellId: string) {
  return getApi().api.v1.wells({ wellId }).geometry.intervals;
}
function program(wellId: string) {
  return getApi().api.v1.wells({ wellId }).geometry["program-sections"];
}
function stations(wellId: string) {
  return getApi().api.v1.wells({ wellId })["survey-stations"];
}

export const intervalApi = {
  list: (wellId: string) =>
    queryOptions({
      queryKey: wellboreKeys.intervals(wellId),
      queryFn: async () =>
        readResponse(
          await intervals(wellId).get(),
          wellboreGeometryIntervalListSchema,
        ),
    }),
  get: async (wellId: string, intervalId: string) =>
    readResponse(
      await intervals(wellId)({ intervalId }).get(),
      wellboreGeometryIntervalSelectSchema,
    ),
  create: async (wellId: string, body: WellboreGeometryIntervalCreate) =>
    readResponse(
      await intervals(wellId).post(
        wellboreGeometryIntervalCreateSchema.parse(body),
      ),
      wellboreGeometryIntervalSelectSchema,
    ),
  update: async (
    wellId: string,
    intervalId: string,
    body: WellboreGeometryIntervalUpdate,
  ) =>
    readResponse(
      await intervals(wellId)({ intervalId }).patch(body),
      wellboreGeometryIntervalSelectSchema,
    ),
  remove: async (wellId: string, intervalId: string) =>
    checkResponse(await intervals(wellId)({ intervalId }).delete()),
};

export const programApi = {
  list: (wellId: string) =>
    queryOptions({
      queryKey: wellboreKeys.program(wellId),
      queryFn: async () =>
        readResponse(
          await program(wellId).get(),
          wellboreGeometryProgramSectionListSchema,
        ),
    }),
  get: async (wellId: string, sectionId: string) =>
    readResponse(
      await program(wellId)({ sectionId }).get(),
      wellboreGeometryProgramSectionSelectSchema,
    ),
  create: async (wellId: string, body: WellboreGeometryProgramSectionCreate) =>
    readResponse(
      await program(wellId).post(
        wellboreGeometryProgramSectionCreateSchema.parse(body),
      ),
      wellboreGeometryProgramSectionSelectSchema,
    ),
  update: async (
    wellId: string,
    sectionId: string,
    body: WellboreGeometryProgramSectionUpdate,
  ) =>
    readResponse(
      await program(wellId)({ sectionId }).patch(body),
      wellboreGeometryProgramSectionSelectSchema,
    ),
  remove: async (wellId: string, sectionId: string) =>
    checkResponse(await program(wellId)({ sectionId }).delete()),
};

export const surveyApi = {
  list: (wellId: string) =>
    queryOptions({
      queryKey: wellboreKeys.survey(wellId),
      queryFn: async () =>
        readResponse(
          await stations(wellId).get(),
          wellboreSurveyStationListSchema,
        ),
    }),
  get: async (wellId: string, stationId: string) =>
    readResponse(
      await stations(wellId)({ stationId }).get(),
      wellboreSurveyStationSelectSchema,
    ),
  create: async (wellId: string, body: WellboreSurveyStationCreate) =>
    readResponse(
      await stations(wellId).post(body),
      wellboreSurveyStationSelectSchema,
    ),
  update: async (
    wellId: string,
    stationId: string,
    body: WellboreSurveyStationUpdate,
  ) =>
    readResponse(
      await stations(wellId)({ stationId }).patch(body),
      wellboreSurveyStationSelectSchema,
    ),
  remove: async (wellId: string, stationId: string) =>
    checkResponse(await stations(wellId)({ stationId }).delete()),
};
