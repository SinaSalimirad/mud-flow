import { Elysia } from "elysia";
import { DomainError } from "./domain-error";

function domainStatus(code: string) {
  switch (code) {
    case "DAILY_REPORT_NOT_FOUND":
    case "INVENTORY_PRODUCT_NOT_FOUND":
    case "MUD_PROPERTY_CONFIGURATION_NOT_FOUND":
    case "MUD_PIT_CONFIGURATION_NOT_FOUND":
    case "SOLIDS_CONTROL_CONFIGURATION_NOT_FOUND":
    case "PUMP_CONFIGURATION_NOT_FOUND":
    case "DRILL_STRING_NOT_FOUND":
    case "PROJECT_NOT_FOUND":
    case "WELL_NOT_FOUND":
    case "GEOMETRY_INTERVAL_NOT_FOUND":
    case "GEOMETRY_PROGRAM_SECTION_NOT_FOUND":
    case "SURVEY_STATION_NOT_FOUND":
      return 404;
    case "DUPLICATE_PLANNED_SECTION_DEPTH":
    case "DUPLICATE_SURVEY_STATION":
    case "DAILY_REPORT_CONFLICT":
    case "INVENTORY_CONFLICT":
    case "MUD_PROPERTY_CONFIGURATION_REVISION_EXISTS":
    case "MUD_PIT_CONFIGURATION_REVISION_EXISTS":
    case "SOLIDS_CONTROL_CONFIGURATION_REVISION_EXISTS":
    case "PUMP_CONFIGURATION_REVISION_EXISTS":
    case "DRILL_STRING_REVISION_EXISTS":
    case "RESOURCE_IN_USE":
    case "PROJECT_ARCHIVED":
    case "WELL_ARCHIVED":
    case "DUPLICATE_WELL_NAME":
      return 409;
    case "INVALID_DAILY_REPORT":
    case "INVALID_HYDRAULICS":
    case "INVALID_INVENTORY":
    case "INVALID_MUD_PROPERTY_CONFIGURATION":
    case "INVALID_MUD_PIT_CONFIGURATION":
    case "INVALID_SOLIDS_CONTROL_CONFIGURATION":
    case "INVALID_PUMP_CONFIGURATION":
    case "INVALID_DRILL_STRING":
    case "INVALID_PROJECT":
    case "INVALID_WELL":
    case "INVALID_GEOMETRY_INTERVAL":
    case "INVALID_GEOMETRY_PROGRAM_SECTION":
    case "INVALID_SURVEY_STATION":
      return 422;
    default:
      return undefined;
  }
}

/** One global boundary maps known domain errors and keeps unexpected failure details in server logs. */
export const httpErrorHandler = new Elysia({
  name: "http-error-handler",
}).onError({ as: "global" }, ({ code, error, status }) => {
  if (error instanceof DomainError) {
    const mappedStatus = domainStatus(error.code);
    if (mappedStatus)
      return status(mappedStatus, { code: error.code, message: error.message });
  }
  // Response validation failures are server defects; never return the failing persisted data.
  if (code === "VALIDATION" && error.type !== "response") {
    return status(422, { code: "VALIDATION_ERROR", message: error.message });
  }
  if (code === "PARSE")
    return status(400, {
      code: "BAD_REQUEST",
      message: "Malformed request body.",
    });
  if (code === "NOT_FOUND")
    return status(404, { code: "NOT_FOUND", message: "Route not found." });
  console.error(error);
  return status(500, {
    code: "INTERNAL_ERROR",
    message: "Something went wrong.",
  });
});
