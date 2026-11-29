import {
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  mock,
  spyOn,
} from "bun:test";
import { DomainError } from "../../../lib/errors/domain-error";
import {
  jsonRequest,
  openControllerTestApp,
  recordId,
  recordMetadata,
  wellId,
} from "./controller-test-helpers";

const path = `/api/v1/wells/${wellId}/survey-stations/${recordId}`;
const row = {
  ...recordMetadata,
  md_m: 0,
  inclination_deg: 120,
  azimuth_deg: 90,
};

describe("Wellbore HTTP registration and error boundary", () => {
  let context: Awaited<ReturnType<typeof openControllerTestApp>>;
  beforeAll(async () => {
    context = await openControllerTestApp();
  });
  afterEach(() => {
    mock.restore();
  });

  it("registers exactly fifteen versioned Wellbore operations without repeated prefixes", () => {
    const bases = [
      ["geometry/intervals", "intervalId"],
      ["geometry/program-sections", "sectionId"],
      ["survey-stations", "stationId"],
    ];
    const expected = bases
      .flatMap(([resource, parameter]) => {
        const base = `/api/v1/wells/:wellId/${resource}`;
        return [
          `GET ${base}`,
          `POST ${base}`,
          `GET ${base}/:${parameter}`,
          `PATCH ${base}/:${parameter}`,
          `DELETE ${base}/:${parameter}`,
        ];
      })
      .sort();
    const actual = context.app.routes
      .filter((route) => route.path.startsWith("/api/v1/wells/"))
      .map((route) => `${route.method} ${route.path}`)
      .sort();
    expect(actual).toEqual(expected);
  });

  const mappings = [
    ["WELL_NOT_FOUND", 404],
    ["GEOMETRY_INTERVAL_NOT_FOUND", 404],
    ["GEOMETRY_PROGRAM_SECTION_NOT_FOUND", 404],
    ["SURVEY_STATION_NOT_FOUND", 404],
    ["DUPLICATE_PLANNED_SECTION_DEPTH", 409],
    ["DUPLICATE_SURVEY_STATION", 409],
    ["RESOURCE_IN_USE", 409],
    ["INVALID_GEOMETRY_INTERVAL", 422],
    ["INVALID_GEOMETRY_PROGRAM_SECTION", 422],
    ["INVALID_SURVEY_STATION", 422],
  ] as const;
  for (const [code, expectedStatus] of mappings) {
    it(`maps ${code} centrally to HTTP ${expectedStatus}`, async () => {
      spyOn(
        context.services.wellboreSurveyStationsServices,
        "update",
      ).mockRejectedValue(
        new DomainError(code, "Expected domain failure.", {
          cause: new Error("private SQL"),
        }),
      );
      const response = await context.app.handle(
        jsonRequest(path, "PATCH", { azimuth_deg: 90 }),
      );
      expect(response.status).toBe(expectedStatus);
      expect(await response.json()).toEqual({
        code,
        message: "Expected domain failure.",
      });
    });
  }

  it("returns HTTP 400 for malformed JSON before invoking a service", async () => {
    const call = spyOn(
      context.services.wellboreSurveyStationsServices,
      "update",
    );
    const response = await context.app.handle(
      new Request(`http://localhost${path}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "BAD_REQUEST",
      message: "Malformed request body.",
    });
    expect(call).not.toHaveBeenCalled();
  });

  it("logs unexpected failures internally and returns a sanitized HTTP 500", async () => {
    const original = new Error(
      "SELECT private_sql; postgres constraint secret_constraint",
    );
    spyOn(
      context.services.wellboreSurveyStationsServices,
      "findById",
    ).mockRejectedValue(original);
    const log = spyOn(console, "error").mockImplementation(() => {});
    const response = await context.app.handle(
      new Request(`http://localhost${path}`),
    );
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      code: "INTERNAL_ERROR",
      message: "Something went wrong.",
    });
    expect(log).toHaveBeenCalledWith(original);
  });

  it("treats a failed response contract as a sanitized server failure", async () => {
    spyOn(
      context.services.wellboreSurveyStationsServices,
      "findById",
    ).mockResolvedValue({ ...row, azimuth_deg: 360 });
    const log = spyOn(console, "error").mockImplementation(() => {});
    const response = await context.app.handle(
      new Request(`http://localhost${path}`),
    );
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      code: "INTERNAL_ERROR",
      message: "Something went wrong.",
    });
    expect(log).toHaveBeenCalled();
  });

  it("does not expose messages from unrecognized domain errors", async () => {
    spyOn(
      context.services.wellboreSurveyStationsServices,
      "findById",
    ).mockRejectedValue(
      new DomainError("UNRECOGNIZED_INTERNAL_FAILURE", "private SQL"),
    );
    spyOn(console, "error").mockImplementation(() => {});
    const response = await context.app.handle(
      new Request(`http://localhost${path}`),
    );
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      code: "INTERNAL_ERROR",
      message: "Something went wrong.",
    });
  });

  it("preserves the existing CORS middleware", async () => {
    spyOn(
      context.services.wellboreSurveyStationsServices,
      "findMany",
    ).mockResolvedValue([]);
    const { env } = await import("../../../config/env");
    const response = await context.app.handle(
      new Request(`http://localhost/api/v1/wells/${wellId}/survey-stations`, {
        headers: { Origin: env.WEB_ORIGIN },
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      env.WEB_ORIGIN,
    );
  });
});
