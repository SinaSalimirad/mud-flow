import {
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  mock,
  spyOn,
} from "bun:test";
import {
  wellboreSurveyStationCreateSchema,
  wellboreSurveyStationListSchema,
  wellboreSurveyStationSelectSchema,
} from "validation";
import { DomainError } from "../../../lib/errors/domain-error";
import {
  jsonRequest,
  openControllerTestApp,
  recordId,
  recordMetadata,
  wellId,
} from "../tests/controller-test-helpers";

const input = wellboreSurveyStationCreateSchema.parse({
  md_m: 1500,
  inclination_deg: 35.125,
  azimuth_deg: 45,
});
const row = { ...input, ...recordMetadata };
const path = `/api/v1/wells/${wellId}/survey-stations`;

describe("wellbore-survey-station controllers", () => {
  let context: Awaited<ReturnType<typeof openControllerTestApp>>;
  beforeAll(async () => {
    context = await openControllerTestApp();
  });
  afterEach(() => {
    mock.restore();
  });

  it("returns an ordered collection or an empty array with HTTP 200", async () => {
    const call = spyOn(
      context.services.wellboreSurveyStationsServices,
      "findMany",
    ).mockResolvedValue([row]);
    const response = await context.app.handle(
      new Request(`http://localhost${path}`),
    );
    expect(response.status).toBe(200);
    const payload = wellboreSurveyStationListSchema.parse(
      await response.json(),
    );
    expect(payload).toEqual([
      {
        ...row,
        created_at: row.created_at.toISOString(),
        updated_at: row.updated_at.toISOString(),
      },
    ]);
    expect(call).toHaveBeenCalledWith(wellId);
    call.mockResolvedValue([]);
    const empty = await context.app.handle(
      new Request(`http://localhost${path}`),
    );
    expect(empty.status).toBe(200);
    expect(await empty.json()).toEqual([]);
  });

  it("reads one record using both URL identifiers and serializes dates", async () => {
    const call = spyOn(
      context.services.wellboreSurveyStationsServices,
      "findById",
    ).mockResolvedValue(row);
    const response = await context.app.handle(
      new Request(`http://localhost${path}/${recordId}`),
    );
    expect(response.status).toBe(200);
    expect(
      wellboreSurveyStationSelectSchema.parse(await response.json()).id,
    ).toBe(recordId);
    expect(call).toHaveBeenCalledWith(wellId, recordId);
  });

  it("creates with HTTP 201 and passes the authoritative validated body", async () => {
    const call = spyOn(
      context.services.wellboreSurveyStationsServices,
      "create",
    ).mockResolvedValue(row);
    const response = await context.app.handle(jsonRequest(path, "POST", input));
    expect(response.status).toBe(201);
    expect(
      wellboreSurveyStationSelectSchema.parse(await response.json()).well_id,
    ).toBe(wellId);
    expect(call).toHaveBeenCalledWith(wellId, input);
  });

  it("passes a partial PATCH without adding omitted fields", async () => {
    const call = spyOn(
      context.services.wellboreSurveyStationsServices,
      "update",
    ).mockResolvedValue({ ...row, ...{ inclination_deg: 120 } });
    const response = await context.app.handle(
      jsonRequest(`${path}/${recordId}`, "PATCH", { inclination_deg: 120 }),
    );
    expect(response.status).toBe(200);
    expect(
      wellboreSurveyStationSelectSchema.safeParse(await response.json())
        .success,
    ).toBe(true);
    expect(call).toHaveBeenCalledWith(wellId, recordId, {
      inclination_deg: 120,
    });
  });

  it("deletes with HTTP 204 and an empty response body", async () => {
    const call = spyOn(
      context.services.wellboreSurveyStationsServices,
      "remove",
    ).mockResolvedValue(row);
    const response = await context.app.handle(
      new Request(`http://localhost${path}/${recordId}`, { method: "DELETE" }),
    );
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(response.headers.get("content-type")).toBeNull();
    expect(call).toHaveBeenCalledWith(wellId, recordId);
  });

  it("rejects invalid UUIDs before invoking services", async () => {
    const list = spyOn(
      context.services.wellboreSurveyStationsServices,
      "findMany",
    );
    const read = spyOn(
      context.services.wellboreSurveyStationsServices,
      "findById",
    );
    const invalidWell = path.replace(wellId, "bad");
    expect(
      (await context.app.handle(new Request(`http://localhost${invalidWell}`)))
        .status,
    ).toBe(422);
    expect(
      (await context.app.handle(new Request(`http://localhost${path}/bad`)))
        .status,
    ).toBe(422);
    expect(list).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });

  it("rejects invalid, unknown, and immutable mutation fields before invoking services", async () => {
    const create = spyOn(
      context.services.wellboreSurveyStationsServices,
      "create",
    );
    const update = spyOn(
      context.services.wellboreSurveyStationsServices,
      "update",
    );
    expect(
      (
        await context.app.handle(
          jsonRequest(path, "POST", { ...input, ...{ azimuth_deg: 360 } }),
        )
      ).status,
    ).toBe(422);
    expect(
      (
        await context.app.handle(
          jsonRequest(`${path}/${recordId}`, "PATCH", {}),
        )
      ).status,
    ).toBe(422);
    for (const field of [
      "id",
      "well_id",
      "created_at",
      "updated_at",
      "unknown",
      "tvd_m",
    ]) {
      expect(
        (
          await context.app.handle(
            jsonRequest(path, "POST", { ...input, [field]: "unexpected" }),
          )
        ).status,
      ).toBe(422);
      expect(
        (
          await context.app.handle(
            jsonRequest(`${path}/${recordId}`, "PATCH", {
              ...{ inclination_deg: 120 },
              [field]: "unexpected",
            }),
          )
        ).status,
      ).toBe(422);
    }
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("maps missing resources to HTTP 404 without leaking error causes", async () => {
    spyOn(
      context.services.wellboreSurveyStationsServices,
      "findById",
    ).mockRejectedValue(
      new DomainError(
        "SURVEY_STATION_NOT_FOUND",
        "Resource not found in this well.",
        { cause: new Error("private SQL") },
      ),
    );
    const response = await context.app.handle(
      new Request(`http://localhost${path}/${recordId}`),
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      code: "SURVEY_STATION_NOT_FOUND",
      message: "Resource not found in this well.",
    });
  });
});
